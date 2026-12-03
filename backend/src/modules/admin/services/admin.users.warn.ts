import { db } from "../../../db";
import { user_moderation_history } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertHasInReviewReport,
  assertNotSelf,
  assertTargetIsBuyerOrSeller,
  lockTargetAccount,
  resolveActorAdminRole,
} from "../../../utils/admin-access";
import { queueTrustNotice } from "../../../utils/trust";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminWarnBody } from "../model/admin.users";

export async function warnUserAccount(
  actorId: string,
  actorRoles: readonly string[],
  targetUserId: string,
  input: AdminWarnBody,
  headers?: Headers,
) {
  assertNotSelf(actorId, targetUserId, "warn your own account");
  const cleanReason = input.reason.trim();
  if (cleanReason.length < 10) {
    throw new OrderError(400, "Provide a warning reason of at least 10 characters.");
  }

  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);

  return db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, targetUserId);
    assertTargetIsBuyerOrSeller(target);
    if (target.accountStatus !== "active" || !target.isActive) {
      throw new OrderError(409, "Warnings can only be issued to active Buyers or Sellers.");
    }

    const reportId = await assertHasInReviewReport(tx, targetUserId, input.reportId);

    const [entry] = await tx
      .insert(user_moderation_history)
      .values({
        targetUserId,
        actorId,
        action: "warn",
        reportId,
        reason: cleanReason,
        previousStatus: target.accountStatus,
        newStatus: "active",
      })
      .returning();

    if (entry) {
      await queueTrustNotice(tx, {
        noticeKey: `admin-warn:${entry.id}`,
        recipientId: targetUserId,
        kind: "trust_action_warning",
        detail: `Official warning from Agrivive moderation: ${cleanReason}`,
      });
    }

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "user.warn",
      targetType: "user",
      targetId: targetUserId,
      metadata: { reportId, reason: cleanReason },
      ...meta,
    });

    return { moderation: entry };
  });
}
