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

export async function clearAdminPermissions(
  actorId: string,
  adminId: string,
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "change permissions on your own account");
  const meta = readRequestMeta(headers);

  await db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);

    const cleared = await tx
      .delete(admin_permissions)
      .where(eq(admin_permissions.adminId, adminId))
      .returning({ permission: admin_permissions.permission });

    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.permissions.clear",
      targetType: "admin",
      targetId: adminId,
      metadata: { clearedPermissions: cleared.map((r) => r.permission) },
      ...meta,
    });
  });

  forgetUserStatus(adminId);
  return { adminId, permissions: [] as string[] };
}
