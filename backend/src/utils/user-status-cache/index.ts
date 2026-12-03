import type { AccountStatus, AdminPermission } from "../admin-permissions";

export interface CachedUserStatus {
  isActive: boolean;
  accountStatus: AccountStatus;
  suspendedUntil: Date | null;
  statusReason: string | null;
  role: string[];
  permissions: AdminPermission[];
  email: string;
  blockReason?: string;
  cachedAt: number;
}

// Account status read by sessionAuth, cached briefly so every request does not query user and permissions tables.
export const userStatusCache = new Map<string, CachedUserStatus>();
export const STATUS_CACHE_TTL_MS = 30_000;

export function forgetUserStatus(userId: string) {
  userStatusCache.delete(userId);
}
