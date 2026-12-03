import { apiRequest } from "@/src/lib/api";
import type {
  AdminAccountSummary,
  AdminPermission,
  AuditLogEntry,
  FeatureFlagItem,
  PromotableBuyer,
} from "../types";

export function listAdmins(params: { status?: string; search?: string; limit?: number; offset?: number } = {}, signal?: AbortSignal) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<{ admins: AdminAccountSummary[]; total: number; limit: number; offset: number }>(
    `/super-admin/admins${suffix}`,
    { signal },
  );
}

export function getAdminDetail(adminId: string, signal?: AbortSignal) {
  return apiRequest<{ admin: AdminAccountSummary }>(`/super-admin/admins/${encodeURIComponent(adminId)}`, { signal });
}

export function createAdmin(body: {
  name: string;
  email: string;
  phone?: string | null;
  password?: string;
  sendResetEmail?: boolean;
}) {
  return apiRequest<{ admin: AdminAccountSummary; resetEmailSent: boolean }>("/super-admin/admins", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function updateAdmin(adminId: string, body: { name?: string; phone?: string | null }) {
  return apiRequest<{ admin: AdminAccountSummary }>(`/super-admin/admins/${encodeURIComponent(adminId)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function sendAdminResetEmail(adminId: string) {
  return apiRequest<{ success: boolean; email: string }>(
    `/super-admin/admins/${encodeURIComponent(adminId)}/reset-password`,
    { method: "POST" },
  );
}

export function suspendAdmin(adminId: string, reason?: string) {
  return apiRequest<{ admin: AdminAccountSummary }>(`/super-admin/admins/${encodeURIComponent(adminId)}/suspend`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function deactivateAdmin(adminId: string, reason?: string) {
  return apiRequest<{ admin: AdminAccountSummary }>(`/super-admin/admins/${encodeURIComponent(adminId)}/deactivate`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function reactivateAdmin(adminId: string, reason?: string) {
  return apiRequest<{ admin: AdminAccountSummary }>(`/super-admin/admins/${encodeURIComponent(adminId)}/reactivate`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function searchBuyersToPromote(search: string, signal?: AbortSignal) {
  const qs = new URLSearchParams();
  if (search.trim()) qs.set("search", search.trim());
  qs.set("limit", "20");
  return apiRequest<{ buyers: PromotableBuyer[] }>(`/super-admin/promotable-buyers?${qs.toString()}`, { signal });
}

export function promoteBuyer(body: { userId?: string; email?: string }) {
  return apiRequest<{ admin: AdminAccountSummary }>("/super-admin/admins/promote", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function demoteAdmin(adminId: string, reason?: string) {
  return apiRequest<{ user: { id: string } }>(`/super-admin/admins/${encodeURIComponent(adminId)}/demote`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function grantPermissions(adminId: string, permissions: AdminPermission[]) {
  return apiRequest<{ adminId: string; permissions: AdminPermission[] }>(
    `/super-admin/admins/${encodeURIComponent(adminId)}/permissions`,
    { method: "POST", body: JSON.stringify({ permissions }) },
  );
}

export function replacePermissions(adminId: string, permissions: AdminPermission[]) {
  return apiRequest<{ adminId: string; permissions: AdminPermission[] }>(
    `/super-admin/admins/${encodeURIComponent(adminId)}/permissions`,
    { method: "PUT", body: JSON.stringify({ permissions }) },
  );
}

export function clearPermissions(adminId: string) {
  return apiRequest<{ adminId: string; permissions: AdminPermission[] }>(
    `/super-admin/admins/${encodeURIComponent(adminId)}/permissions`,
    { method: "DELETE" },
  );
}

export function toggleFeatureFlag(key: string, enabled: boolean) {
  return apiRequest<{ feature: FeatureFlagItem }>(`/super-admin/features/${encodeURIComponent(key)}`, {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

export function listAuditLogs(
  params: { action?: string; targetType?: string; actorId?: string; limit?: number; offset?: number } = {},
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams();
  if (params.action?.trim()) qs.set("action", params.action.trim());
  if (params.targetType) qs.set("targetType", params.targetType);
  if (params.actorId?.trim()) qs.set("actorId", params.actorId.trim());
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<{ logs: AuditLogEntry[]; total: number; limit: number; offset: number }>(
    `/super-admin/audit-logs${suffix}`,
    { signal },
  );
}
