import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { user, user_moderation_history } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertHasInReviewReport,
  assertNotSelf,
  assertTargetIsBuyerOrSeller,
  lockTargetAccount,
  resolveActorAdminRole,
  revokeUserSessions,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { queueTrustNotice } from "../../../utils/trust";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminSuspendBody } from "../model/admin.users";

export async function suspendUserAccount(
  actorId: string,
  actorRoles: readonly string[],
  targetUserId: string,
  input: AdminSuspendBody,
  headers?: Headers,
) {
  assertNotSelf(actorId, targetUserId, "suspend your own account");
  const cleanReason = input.reason.trim();
  if (cleanReason.length < 10) {
    throw new OrderError(400, "Provide a suspension reason of at least 10 characters.");
  }

  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);

  const result = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, targetUserId);
    assertTargetIsBuyerOrSeller(target);
    if (target.accountStatus !== "active" || !target.isActive) {
      throw new OrderError(409, "Only active Buyers or Sellers can be suspended.");
    }

    const reportId = await assertHasInReviewReport(tx, targetUserId, input.reportId);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + input.durationHours * 3_600_000);

    await tx
      .update(user)
      .set({
        accountStatus: "suspended",
        isActive: false,
        suspendedUntil: expiresAt,
        statusReason: cleanReason,
        updatedAt: now,
      })
      .where(eq(user.id, targetUserId));

    await revokeUserSessions(tx, targetUserId);

    const [entry] = await tx
      .insert(user_moderation_history)
      .values({
        targetUserId,
        actorId,
        action: "suspend",
        reportId,
        reason: cleanReason,
        durationHours: input.durationHours,
        expiresAt,
        previousStatus: target.accountStatus,
        newStatus: "suspended",
      })
      .returning();

    if (entry) {
      await queueTrustNotice(tx, {
        noticeKey: `admin-suspend:${entry.id}`,
        recipientId: targetUserId,
        kind: "trust_action_restriction",
        detail: `Your account has been suspended for ${input.durationHours} hour(s): ${cleanReason}`,
      });
    }

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "user.suspend",
      targetType: "user",
      targetId: targetUserId,
      metadata: {
        reportId,
        durationHours: input.durationHours,
        expiresAt: expiresAt.toISOString(),
        reason: cleanReason,
      },
      ...meta,
    });

    return entry;
  });

  forgetUserStatus(targetUserId);
  return { moderation: result };
}
