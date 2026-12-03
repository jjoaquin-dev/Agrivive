import { and, eq, isNotNull, isNull, lte, or } from "drizzle-orm";
import { db } from "../../db";
import { trust_actions, user } from "../../db/schema";
import { forgetUserStatus } from "../user-status-cache";
import { queueTrustNotice } from ".";

export async function expireTrustRestrictions(limit = 100) {
  const now = new Date();
  const ended = or(
    lte(trust_actions.endsAt, now),
    and(isNull(trust_actions.endsAt), lte(trust_actions.createdAt, new Date(now.getTime() - 72 * 3_600_000))),
  );
  const due = await db
    .select({ id: trust_actions.id })
    .from(trust_actions)
    .where(and(eq(trust_actions.actionType, "temporary_restriction"), isNull(trust_actions.revokedAt), ended))
    .limit(limit);
  let expired = 0;
  for (const row of due) {
    const didExpire = await db.transaction(async (tx) => {
      const [action] = await tx
        .select()
        .from(trust_actions)
        .where(
          and(
            eq(trust_actions.id, row.id),
            eq(trust_actions.actionType, "temporary_restriction"),
            isNull(trust_actions.revokedAt),
            ended,
          ),
        )
        .for("update")
        .limit(1);
      if (!action) return false;
      await tx
        .update(trust_actions)
        .set({
          revokedAt: now,
          revocationReason: "Temporary restriction expired",
        })
        .where(eq(trust_actions.id, action.id));
      if (action.sourceOrderId) {
        await queueTrustNotice(tx, {
          noticeKey: `trust-action-expired:${action.actionKey}`,
          recipientId: action.subjectId,
          orderId: action.sourceOrderId,
          kind: "trust_action_expired",
        });
      }
      return true;
    });
    if (didExpire) expired++;
  }

  // Reopen timed Buyer/Seller suspensions that have passed suspendedUntil (never touches indefinite Admin suspensions).
  const dueSuspensions = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.accountStatus, "suspended"), isNotNull(user.suspendedUntil), lte(user.suspendedUntil, now)))
    .limit(limit);

  for (const candidate of dueSuspensions) {
    const reopened = await db.transaction(async (tx) => {
      const [locked] = await tx
        .select({ id: user.id, suspendedUntil: user.suspendedUntil })
        .from(user)
        .where(and(eq(user.id, candidate.id), eq(user.accountStatus, "suspended"), isNotNull(user.suspendedUntil)))
        .for("update")
        .limit(1);
      if (!locked?.suspendedUntil || locked.suspendedUntil > now) return false;
      const openBlocks = await tx
        .select({ id: trust_actions.id })
        .from(trust_actions)
        .where(
          and(
            eq(trust_actions.subjectId, locked.id),
            eq(trust_actions.actionType, "blocked"),
            isNull(trust_actions.revokedAt),
          ),
        )
        .limit(1);
      await tx
        .update(user)
        .set({
          accountStatus: "active",
          suspendedUntil: null,
          statusReason: null,
          isActive: openBlocks.length === 0,
        })
        .where(eq(user.id, locked.id));
      return true;
    });
    if (reopened) {
      forgetUserStatus(candidate.id);
      expired++;
    }
  }

  return expired;
}
