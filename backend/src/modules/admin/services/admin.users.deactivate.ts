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
import type { AdminBlockOrDeactivateBody } from "../model/admin.users";

export async function deactivateUserAccount(
  actorId: string,
  actorRoles: readonly string[],
  targetUserId: string,
  input: AdminBlockOrDeactivateBody,
  headers?: Headers,
) {
  assertNotSelf(actorId, targetUserId, "deactivate your own account");
  const cleanReason = input.reason.trim();
  if (cleanReason.length < 10) {
    throw new OrderError(400, "Provide a deactivation reason of at least 10 characters.");
  }

  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);

  const result = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, targetUserId);
    assertTargetIsBuyerOrSeller(target);
    if (target.accountStatus !== "active" && target.accountStatus !== "suspended") {
      throw new OrderError(409, "Only active or suspended Buyers and Sellers can be deactivated.");
    }

    const reportId = await assertHasInReviewReport(tx, targetUserId, input.reportId);

    await tx
      .update(user)
      .set({
        accountStatus: "deactivated",
        isActive: false,
        suspendedUntil: null,
        statusReason: cleanReason,
        updatedAt: new Date(),
      })
      .where(eq(user.id, targetUserId));

    await revokeUserSessions(tx, targetUserId);

    const [entry] = await tx
      .insert(user_moderation_history)
      .values({
        targetUserId,
        actorId,
        action: "deactivate",
        reportId,
        reason: cleanReason,
        previousStatus: target.accountStatus,
        newStatus: "deactivated",
      })
      .returning();

    if (entry) {
      await queueTrustNotice(tx, {
        noticeKey: `admin-deactivate:${entry.id}`,
        recipientId: targetUserId,
        kind: "trust_action_blocked",
        detail: `Your account has been deactivated by Agrivive moderation: ${cleanReason}`,
      });
    }

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "user.deactivate",
      targetType: "user",
      targetId: targetUserId,
      metadata: {
        reportId,
        previousStatus: target.accountStatus,
        reason: cleanReason,
      },
      ...meta,
    });

    return entry;
  });

  forgetUserStatus(targetUserId);
  return { moderation: result };
}
