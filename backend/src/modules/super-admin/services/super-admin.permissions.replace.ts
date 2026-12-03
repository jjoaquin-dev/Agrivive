import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions } from "../../../db/schema";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminPermission } from "../../../utils/admin-permissions";

export async function replaceAdminPermissions(
  actorId: string,
  adminId: string,
  permissions: AdminPermission[],
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "change permissions on your own account");
  const unique = [...new Set(permissions)];
  const meta = readRequestMeta(headers);

  const result = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);

    const beforeRows = await tx
      .select({ permission: admin_permissions.permission })
      .from(admin_permissions)
      .where(eq(admin_permissions.adminId, adminId));

    await tx.delete(admin_permissions).where(eq(admin_permissions.adminId, adminId));

    if (unique.length > 0) {
      await tx.insert(admin_permissions).values(
        unique.map((permission) => ({
          adminId,
          permission,
          grantedBy: actorId,
        })),
      );
    }

    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.permissions.replace",
      targetType: "admin",
      targetId: adminId,
      metadata: {
        previousPermissions: beforeRows.map((r) => r.permission),
        permissions: unique,
      },
      ...meta,
    });

    return unique;
  });

  forgetUserStatus(adminId);
  return { adminId, permissions: result };
}
