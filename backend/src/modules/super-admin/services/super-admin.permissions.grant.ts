import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
} from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminPermission } from "../../../utils/admin-permissions";

export async function grantAdminPermissions(
  actorId: string,
  adminId: string,
  permissions: AdminPermission[],
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "change permissions on your own account");
  const unique = [...new Set(permissions)];
  if (!unique.length) {
    throw new OrderError(400, "Select at least one permission to grant.");
  }
  const meta = readRequestMeta(headers);

  const result = await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);

    await tx
      .insert(admin_permissions)
      .values(
        unique.map((permission) => ({
          adminId,
          permission,
          grantedBy: actorId,
        })),
      )
      .onConflictDoNothing({
        target: [admin_permissions.adminId, admin_permissions.permission],
      });

    const allRows = await tx
      .select({ permission: admin_permissions.permission })
      .from(admin_permissions)
      .where(eq(admin_permissions.adminId, adminId));

    const current = allRows.map((row) => row.permission);
    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.permissions.grant",
      targetType: "admin",
      targetId: adminId,
      metadata: { granted: unique, resultingPermissions: current },
      ...meta,
    });
    return current;
  });

  forgetUserStatus(adminId);
  return { adminId, permissions: result };
}
