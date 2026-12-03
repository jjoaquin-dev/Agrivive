import { apiRequest } from "@/src/lib/api";
import type { AdminReportRow } from "../types";

export function listReports(
  params: { status?: string; reason?: string; search?: string; subjectId?: string; limit?: number; offset?: number } = {},
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.reason) qs.set("reason", params.reason);
  if (params.subjectId) qs.set("subjectId", params.subjectId);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<{ reports: AdminReportRow[]; total: number; limit: number; offset: number }>(
    `/admin/reports${suffix}`,
    { signal },
  );
}

export function getReportDetail(id: string, signal?: AbortSignal) {
  return apiRequest<{ report: AdminReportRow }>(`/admin/reports/${encodeURIComponent(id)}`, { signal });
}

export function updateReportStatus(
  id: string,
  body: {
    status: "submitted" | "pending_corroboration" | "in_review" | "confirmed" | "rejected" | "resolved" | "dismissed";
    adminNotes?: string;
    resolution?: string;
  },
) {
  return apiRequest<{ report: AdminReportRow }>(`/admin/reports/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
