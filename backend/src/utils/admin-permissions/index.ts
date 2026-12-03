export const ADMIN_PERMISSIONS = [
  "accreditation.review",
  "reports.manage",
  "users.warn",
  "users.suspend",
  "users.block",
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export type AccountStatus =
  | "active"
  | "pending_accreditation"
  | "suspended"
  | "blocked"
  | "deactivated";

export const INVESTIGATION_PERMISSIONS: readonly AdminPermission[] = [
  "reports.manage",
  "users.warn",
  "users.suspend",
  "users.block",
];

const permissionSet = new Set<string>(ADMIN_PERMISSIONS);

export function isAdminPermission(value: string): value is AdminPermission {
  return permissionSet.has(value);
}

export function effectiveAdminPermissions(
  roles: readonly string[],
  granted: readonly AdminPermission[],
): AdminPermission[] {
  if (roles.includes("super_admin")) {
    return [...ADMIN_PERMISSIONS];
  }
  if (!roles.includes("admin")) {
    return [];
  }
  const unique = new Set<AdminPermission>();
  for (const perm of granted) {
    if (isAdminPermission(perm)) unique.add(perm);
  }
  return [...unique];
}
