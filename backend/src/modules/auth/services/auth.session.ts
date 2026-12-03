import Elysia from "elysia";
import { eq } from "drizzle-orm";
import { auth } from "..";
import { db } from "../../../db";
import { admin_permissions, user as users } from "../../../db/schema";
import { touchUserActivity } from "../../../utils/user-activity";
import { readAccountBlock } from "../../../utils/trust/read-account-block";
import { type CachedUserStatus, STATUS_CACHE_TTL_MS, userStatusCache } from "../../../utils/user-status-cache";
import { type AccountStatus, type AdminPermission, effectiveAdminPermissions } from "../../../utils/admin-permissions";
import { type FeatureFlagKey, isFeatureEnabled } from "../../../utils/feature-flags";

export type Rtype = "admin" | "super_admin" | "buyer" | "seller" | "stakeholder";

export interface AdminGuardOptions {
  permission?: AdminPermission;
  anyPermission?: readonly AdminPermission[];
  featureFlag?: FeatureFlagKey;
}

export interface ApplicantGuardOptions {
  roles?: readonly ("buyer" | "seller")[];
  featureFlag?: FeatureFlagKey;
}

export const sellerRoute = new Elysia({ name: "auth.session" });

async function loadCachedStatus(userId: string): Promise<CachedUserStatus | null> {
  const now = Date.now();
  const existing = userStatusCache.get(userId);
  if (existing && now - existing.cachedAt <= STATUS_CACHE_TTL_MS) return existing;

  const [current] = await db.select({
    role: users.role,
    isActive: users.isActive,
    accountStatus: users.accountStatus,
    suspendedUntil: users.suspendedUntil,
    statusReason: users.statusReason,
    email: users.email,
  }).from(users).where(eq(users.id, userId)).limit(1);
  if (!current) return null;

  const roles = current.role ?? [];
  let accountStatus = current.accountStatus as AccountStatus;
  let isActive = Boolean(current.isActive);
  let blockReason: string | undefined;

  if (accountStatus !== "pending_accreditation" && (!isActive || accountStatus !== "active")) {
    blockReason = (await readAccountBlock(userId)) ?? undefined;
    if (!blockReason) {
      isActive = true;
      accountStatus = "active";
    }
  }

  let granted: AdminPermission[] = [];
  if (roles.includes("admin") && !roles.includes("super_admin")) {
    const permRows = await db.select({ permission: admin_permissions.permission })
      .from(admin_permissions).where(eq(admin_permissions.adminId, userId));
    granted = permRows.map((row) => row.permission as AdminPermission);
  }

  const cached: CachedUserStatus = {
    isActive,
    accountStatus,
    suspendedUntil: current.suspendedUntil,
    statusReason: current.statusReason,
    role: roles,
    permissions: effectiveAdminPermissions(roles, granted),
    email: current.email,
    blockReason,
    cachedAt: now,
  };
  if (userStatusCache.size > 5_000) userStatusCache.clear();
  userStatusCache.set(userId, cached);
  return cached;
}

function expandUserRoles(cached: CachedUserStatus): string[] {
  const userRoles = [...cached.role];
  const stakeholderEmails = new Set(
    (process.env.STAKEHOLDER_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
  );
  if (!userRoles.includes("admin") && !userRoles.includes("super_admin")
    && stakeholderEmails.has(cached.email.toLowerCase()) && !userRoles.includes("stakeholder")) {
    userRoles.push("stakeholder");
  }
  return userRoles;
}

export const sessionAuth = new Elysia().macro({
  role: (allowedRoles: Rtype[] = []) => ({
    async resolve({ request, status }) {
      const authSession = await auth.api.getSession({ headers: request.headers });
      if (!authSession) return status(401, { message: "Please sign in to continue." });
      const cached = await loadCachedStatus(authSession.user.id);
      if (!cached) return status(403, { message: "Account not found or access denied." });
      if (cached.accountStatus === "pending_accreditation") {
        return status(403, { code: "ACCREDITATION_PENDING", message: "Your account is awaiting accreditation approval." });
      }
      if (!cached.isActive || cached.accountStatus !== "active") {
        return status(403, { message: cached.blockReason || "Your account is paused. Please restore your account to continue." });
      }
      void touchUserActivity(authSession.user.id);
      const userRoles = expandUserRoles(cached);
      if (!userRoles.some((role) => allowedRoles.includes(role as Rtype))) {
        return status(403, { message: `You do not have permission to do that. This action requires a ${allowedRoles.join(" or ")} account.` });
      }
      return {
        user: { ...authSession.user, role: userRoles, isActive: cached.isActive, accountStatus: cached.accountStatus, permissions: cached.permissions },
        session: authSession.session,
      };
    },
  }),
  adminGuard: (opts: AdminGuardOptions) => ({
    async resolve({ request, status }) {
      const authSession = await auth.api.getSession({ headers: request.headers });
      if (!authSession) return status(401, { message: "Please sign in to continue." });
      const cached = await loadCachedStatus(authSession.user.id);
      if (!cached) return status(403, { message: "Account not found or access denied." });
      if (!cached.isActive || cached.accountStatus !== "active") {
        return status(403, { message: cached.blockReason || "Your administrator access is currently inactive." });
      }
      const userRoles = cached.role;
      const isSuperAdmin = userRoles.includes("super_admin");
      if (!isSuperAdmin && !userRoles.includes("admin")) {
        return status(403, { message: "Administrator access is required." });
      }
      if (opts.featureFlag && !isSuperAdmin && !(await isFeatureEnabled(opts.featureFlag))) {
        return status(403, { code: "FEATURE_DISABLED", message: `The ${opts.featureFlag} feature is currently disabled.` });
      }
      if (opts.permission && !isSuperAdmin && !cached.permissions.includes(opts.permission)) {
        return status(403, { message: `Missing required permission: ${opts.permission}.` });
      }
      if (opts.anyPermission && !isSuperAdmin && !opts.anyPermission.some((perm) => cached.permissions.includes(perm))) {
        return status(403, { message: "You do not have permission to access this moderation view." });
      }
      void touchUserActivity(authSession.user.id);
      return {
        user: { ...authSession.user, role: userRoles, isActive: cached.isActive, accountStatus: cached.accountStatus, permissions: cached.permissions },
        session: authSession.session,
      };
    },
  }),
  applicantGuard: (opts: ApplicantGuardOptions = {}) => ({
    async resolve({ request, status }) {
      const authSession = await auth.api.getSession({ headers: request.headers });
      if (!authSession) return status(401, { message: "Please sign in to continue." });
      const cached = await loadCachedStatus(authSession.user.id);
      if (!cached) return status(403, { message: "Account not found or access denied." });
      const userRoles = cached.role;
      if (userRoles.includes("admin") || userRoles.includes("super_admin")) {
        return status(403, { message: "Administrators cannot use applicant or generic document endpoints." });
      }
      const allowed = opts.roles ?? ["buyer", "seller"];
      if (!userRoles.some((role) => allowed.includes(role as "buyer" | "seller"))) {
        return status(403, { message: "This action is only available to Buyer or Seller accounts." });
      }
      if (cached.accountStatus !== "pending_accreditation" && !(cached.accountStatus === "active" && cached.isActive)) {
        return status(403, { message: cached.blockReason || "Your account cannot access this resource right now." });
      }
      if (opts.featureFlag && !(await isFeatureEnabled(opts.featureFlag))) {
        return status(403, { code: "FEATURE_DISABLED", message: `The ${opts.featureFlag} feature is currently disabled.` });
      }
      void touchUserActivity(authSession.user.id);
      return {
        user: { ...authSession.user, role: userRoles, isActive: cached.isActive, accountStatus: cached.accountStatus, permissions: cached.permissions },
        session: authSession.session,
      };
    },
  }),
});
