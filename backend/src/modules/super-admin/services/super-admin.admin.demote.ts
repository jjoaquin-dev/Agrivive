import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions, user } from "../../../db/schema";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
  revokeUserSessions,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";

export async function demoteAdminToBuyer(
  actorId: string,
  adminId: string,
  reason?: string,
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "demote your own account");
  const meta = readRequestMeta(headers);

  const demoted = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);

    const clearedPerms = await tx
      .delete(admin_permissions)
      .where(eq(admin_permissions.adminId, adminId))
      .returning({ permission: admin_permissions.permission });

    // If the Admin was suspended via admin revoke-access (no suspendedUntil), restore buyer active status; preserve deactivation.
    const reopenFromAdminRevoke =
      target.accountStatus === "suspended" && target.suspendedUntil === null;

    const [updated] = await tx
      .update(user)
      .set({
        role: ["buyer"],
        ...(reopenFromAdminRevoke
          ? { accountStatus: "active" as const, isActive: true, statusReason: null }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(user.id, adminId))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
      });

    await revokeUserSessions(tx, adminId);
    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.demote",
      targetType: "user",
      targetId: adminId,
      metadata: {
        email: target.email,
        clearedPermissions: clearedPerms.map((p) => p.permission),
        reason: reason?.trim() || null,
      },
      ...meta,
    });

    return updated;
  });

  forgetUserStatus(adminId);
  return { user: demoted };
}
