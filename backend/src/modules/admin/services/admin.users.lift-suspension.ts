import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { trust_actions, user, user_moderation_history } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertNotSelf,
  assertTargetIsBuyerOrSeller,
  lockTargetAccount,
  resolveActorAdminRole,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { queueTrustNotice } from "../../../utils/trust";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";

export async function liftUserSuspension(
  actorId: string,
  actorRoles: readonly string[],
  targetUserId: string,
  reason: string,
  headers?: Headers,
) {
  assertNotSelf(actorId, targetUserId, "lift a restriction on your own account");
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    throw new OrderError(400, "Provide a reason of at least 5 characters.");
  }

  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);

  const result = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, targetUserId);
    assertTargetIsBuyerOrSeller(target);

    if (target.accountStatus === "blocked" || target.accountStatus === "deactivated") {
      throw new OrderError(
        409,
        "This account is permanently blocked or deactivated. Lifting it requires users.block via lift-block.",
      );
    }
    if (target.accountStatus !== "suspended") {
      throw new OrderError(409, "This account does not have an active suspension to lift.");
    }

    const openBlocks = await tx
      .select({ id: trust_actions.id })
      .from(trust_actions)
      .where(
        and(
          eq(trust_actions.subjectId, targetUserId),
          eq(trust_actions.actionType, "blocked"),
          isNull(trust_actions.revokedAt),
        ),
      )
      .limit(1);

    await tx
      .update(user)
      .set({
        accountStatus: "active",
        isActive: openBlocks.length === 0,
        suspendedUntil: null,
        statusReason: null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, targetUserId));

    const [entry] = await tx
      .insert(user_moderation_history)
      .values({
        targetUserId,
        actorId,
        action: "lift_suspension",
        reason: cleanReason,
        previousStatus: target.accountStatus,
        newStatus: "active",
      })
      .returning();

    if (entry) {
      await queueTrustNotice(tx, {
        noticeKey: `admin-lift-suspend:${entry.id}`,
        recipientId: targetUserId,
        kind: "trust_action_notice",
        detail: `Your suspension has been lifted: ${cleanReason}`,
      });
    }

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "user.lift_suspension",
      targetType: "user",
      targetId: targetUserId,
      metadata: { reason: cleanReason },
      ...meta,
    });

    return entry;
  });

  forgetUserStatus(targetUserId);
  return { moderation: result };
}
