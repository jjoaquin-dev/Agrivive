import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
  revokeUserSessions,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";

export async function suspendAdminAccount(
  actorId: string,
  adminId: string,
  reason?: string,
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "suspend your own account");
  const cleanReason = reason?.trim() || "Access revoked by Super Admin.";
  const meta = readRequestMeta(headers);

  const updated = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);
    if (target.accountStatus === "suspended") {
      throw new OrderError(409, "Admin account is already suspended.");
    }
    if (target.accountStatus === "deactivated") {
      throw new OrderError(409, "Admin account is already deactivated.");
    }

    const [row] = await tx
      .update(user)
      .set({
        accountStatus: "suspended",
        isActive: false,
        suspendedUntil: null,
        statusReason: cleanReason,
        updatedAt: new Date(),
      })
      .where(eq(user.id, adminId))
      .returning({
        id: user.id,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
        statusReason: user.statusReason,
      });

    await revokeUserSessions(tx, adminId);
    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.suspend",
      targetType: "admin",
      targetId: adminId,
      metadata: { previousStatus: target.accountStatus, reason: cleanReason },
      ...meta,
    });
    return row;
  });

  forgetUserStatus(adminId);
  return { admin: updated };
}
