import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";

export async function reactivateAdminAccount(
  actorId: string,
  adminId: string,
  reason?: string,
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "reactivate your own account");
  const meta = readRequestMeta(headers);

  const updated = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);
    if (target.accountStatus === "active" && target.isActive) {
      throw new OrderError(409, "Admin account is already active.");
    }

    const [row] = await tx
      .update(user)
      .set({
        accountStatus: "active",
        isActive: true,
        suspendedUntil: null,
        statusReason: null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, adminId))
      .returning({
        id: user.id,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
      });

    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.reactivate",
      targetType: "admin",
      targetId: adminId,
      metadata: { previousStatus: target.accountStatus, reason: reason?.trim() || null },
      ...meta,
    });
    return row;
  });

  forgetUserStatus(adminId);
  return { admin: updated };
}
