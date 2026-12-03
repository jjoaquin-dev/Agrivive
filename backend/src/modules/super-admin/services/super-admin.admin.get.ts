import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";

export async function getAdminAccount(adminId: string) {
  const [row] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      accountStatus: user.accountStatus,
      statusReason: user.statusReason,
      isActive: user.isActive,
      twoFactorEnabled: user.twoFactorEnabled,
      lastActiveAt: user.lastActiveAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .where(eq(user.id, adminId))
    .limit(1);

  if (!row) throw new OrderError(404, "Admin account not found.");
  const roles = row.role ?? [];
  if (roles.includes("super_admin") || !roles.includes("admin")) {
    throw new OrderError(404, "Admin account not found.");
  }

  const perms = await db
    .select({
      permission: admin_permissions.permission,
      grantedBy: admin_permissions.grantedBy,
      createdAt: admin_permissions.createdAt,
    })
    .from(admin_permissions)
    .where(eq(admin_permissions.adminId, adminId));

  return {
    admin: {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      accountStatus: row.accountStatus,
      statusReason: row.statusReason,
      isActive: row.isActive,
      twoFactorEnabled: row.twoFactorEnabled,
      lastActiveAt: row.lastActiveAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      permissions: perms.map((p) => p.permission),
      permissionDetails: perms,
    },
  };
}
