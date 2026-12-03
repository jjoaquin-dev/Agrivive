import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  type AdminPermission,
  effectiveAdminPermissions,
} from "../../../utils/admin-permissions";
import { listFeatureFlags } from "../../../utils/feature-flags";
import { getAvatarDisplayUrl } from "../../../utils/s3-avatar";

export async function readAdminSessionMe(userId: string) {
  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      image: user.image,
      role: user.role,
      accountStatus: user.accountStatus,
      isActive: user.isActive,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!account) throw new OrderError(404, "Administrator account not found.");
  const roles = account.role ?? [];
  const isSuperAdmin = roles.includes("super_admin");
  if (!isSuperAdmin && !roles.includes("admin")) {
    throw new OrderError(403, "Administrator access is required.");
  }

  const [permRows, features, image] = await Promise.all([
    isSuperAdmin
      ? Promise.resolve([])
      : db
          .select({ permission: admin_permissions.permission })
          .from(admin_permissions)
          .where(eq(admin_permissions.adminId, userId)),
    listFeatureFlags(),
    getAvatarDisplayUrl(account.image),
  ]);

  const permissions = effectiveAdminPermissions(
    roles,
    permRows.map((row) => row.permission as AdminPermission),
  );

  return {
    account: {
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone,
      image,
      roles,
      primaryRole: isSuperAdmin ? ("super_admin" as const) : ("admin" as const),
      accountStatus: account.accountStatus,
      isActive: account.isActive,
      twoFactorEnabled: account.twoFactorEnabled,
      createdAt: account.createdAt,
    },
    permissions,
    features,
  };
}
