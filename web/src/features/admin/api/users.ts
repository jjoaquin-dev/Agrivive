import { apiRequest } from "@/src/lib/api";
import type { AccountStatus, AdminReportRow, ModeratableUserRow } from "../types";

export interface UserModerationRecord {
  id: string;
  action: "warn" | "suspend" | "lift_suspension" | "block" | "deactivate" | "lift_block";
  reportId: string | null;
  reason: string;
  durationHours: number | null;
  expiresAt: string | null;
  previousStatus: AccountStatus;
  newStatus: AccountStatus;
  actorId: string;
  actorName: string | null;
  createdAt: string;
}

export interface UserInvestigationDetail {
  user: ModeratableUserRow;
  sellerProfile: {
    id: string;
    shopName: string;
    detailAddress: string;
    phoneNumber: string | null;
    createdAt: string;
  } | null;
  trustStanding: {
    score: number;
    level: string;
    trusted: boolean;
    underWatch: boolean;
    needsReview: boolean;
  };
  inReviewReports: AdminReportRow[];
  reportsAgainst: AdminReportRow[];
  automatedTrustActions: {
    id: string;
    actionType: string;
    level: string | null;
    weightedPoints: number;
    reason: string;
    startsAt: string;
    endsAt: string | null;
    revokedAt: string | null;
    createdAt: string;
  }[];
  moderationHistory: UserModerationRecord[];
}

export function listUsers(
  params: {
    role?: "buyer" | "seller";
    accountStatus?: AccountStatus;
    hasInReviewReport?: boolean;
    search?: string;
    limit?: number;
    offset?: number;
  } = {},
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams();
  if (params.role) qs.set("role", params.role);
  if (params.accountStatus) qs.set("accountStatus", params.accountStatus);
  if (params.hasInReviewReport) qs.set("hasInReviewReport", "true");
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<{ users: ModeratableUserRow[]; total: number; limit: number; offset: number }>(
    `/admin/users${suffix}`,
    { signal },
  );
}

export function getUserInvestigation(userId: string, signal?: AbortSignal) {
  return apiRequest<UserInvestigationDetail>(`/admin/users/${encodeURIComponent(userId)}`, { signal });
}

export function warnUser(userId: string, body: { reason: string; reportId?: string }) {
  return apiRequest<{ moderation: UserModerationRecord }>(`/admin/users/${encodeURIComponent(userId)}/warn`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function suspendUser(
  userId: string,
  body: { durationHours: number; reason: string; reportId?: string },
) {
  return apiRequest<{ moderation: UserModerationRecord }>(`/admin/users/${encodeURIComponent(userId)}/suspend`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function liftUserSuspension(userId: string, reason: string) {
  return apiRequest<{ moderation: UserModerationRecord }>(
    `/admin/users/${encodeURIComponent(userId)}/lift-suspension`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

export function blockUser(userId: string, body: { reason: string; reportId?: string }) {
  return apiRequest<{ moderation: UserModerationRecord }>(`/admin/users/${encodeURIComponent(userId)}/block`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function deactivateUser(userId: string, body: { reason: string; reportId?: string }) {
  return apiRequest<{ moderation: UserModerationRecord }>(`/admin/users/${encodeURIComponent(userId)}/deactivate`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function liftUserBlock(userId: string, reason: string) {
  return apiRequest<{ moderation: UserModerationRecord }>(`/admin/users/${encodeURIComponent(userId)}/lift-block`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}
