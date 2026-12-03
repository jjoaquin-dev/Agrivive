import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../../db";
import { trust_actions, user } from "../../db/schema";
import { blockedMessage, formatRemainingTime, pausedMessage, restrictionEnd } from "./access";

export async function readAccountBlock(userId: string): Promise<string | null> {
  const [account] = await db
    .select({
      accountStatus: user.accountStatus,
      suspendedUntil: user.suspendedUntil,
      statusReason: user.statusReason,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (account) {
    if (account.accountStatus === "deactivated") {
      return account.statusReason
        ? `Your account has been deactivated: ${account.statusReason}`
        : "Your account has been deactivated.";
    }
    if (account.accountStatus === "blocked") {
      return account.statusReason
        ? `Your account has been blocked by an administrator: ${account.statusReason}`
        : "Your account has been blocked by an administrator.";
    }
    if (account.accountStatus === "suspended") {
      const now = new Date();
      if (account.suspendedUntil && account.suspendedUntil <= now) {
        const openBlocks = await db
          .select({ id: trust_actions.id })
          .from(trust_actions)
          .where(
            and(
              eq(trust_actions.subjectId, userId),
              eq(trust_actions.actionType, "blocked"),
              isNull(trust_actions.revokedAt),
            ),
          )
          .limit(1);
        await db
          .update(user)
          .set({
            accountStatus: "active",
            suspendedUntil: null,
            statusReason: null,
            isActive: openBlocks.length === 0,
          })
          .where(eq(user.id, userId));
      } else if (account.suspendedUntil) {
        const remaining = formatRemainingTime(account.suspendedUntil.getTime() - now.getTime());
        const reason = account.statusReason || "Platform policy violation.";
        return `Your account is suspended: ${reason} Suspension ends in ${remaining}.`;
      } else {
        return account.statusReason
          ? `Your administrator access is suspended: ${account.statusReason}`
          : "Your administrator access is suspended.";
      }
    }
    if (account.accountStatus === "pending_accreditation") {
      return "Your account is awaiting accreditation approval.";
    }
  }

  const open = await db
    .select({
      id: trust_actions.id,
      actionType: trust_actions.actionType,
      reason: trust_actions.reason,
      endsAt: trust_actions.endsAt,
      createdAt: trust_actions.createdAt,
    })
    .from(trust_actions)
    .where(
      and(
        eq(trust_actions.subjectId, userId),
        inArray(trust_actions.actionType, ["blocked", "temporary_restriction"]),
        isNull(trust_actions.revokedAt),
      ),
    );

  const blocked = open.find((row) => row.actionType === "blocked");
  if (blocked) return blockedMessage(blocked.reason);

  const now = new Date();
  const live = open
    .filter((row) => restrictionEnd(row.endsAt, row.createdAt) > now)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  if (live) return pausedMessage(live.reason, live.endsAt, live.createdAt);

  if (open.length) {
    await db.transaction(async (tx) => {
      await tx
        .update(trust_actions)
        .set({ revokedAt: now, revocationReason: "Temporary restriction expired" })
        .where(inArray(trust_actions.id, open.map((row) => row.id)));
      await tx.update(user).set({ isActive: true }).where(eq(user.id, userId));
    });
    return null;
  }
  return null;
}
