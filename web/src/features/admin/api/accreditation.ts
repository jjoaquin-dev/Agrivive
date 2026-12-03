import { apiRequest } from "@/src/lib/api";
import type { AccreditationApplicationRow } from "../types";

export function listAccreditation(
  params: { status?: string; targetRole?: string; search?: string; limit?: number; offset?: number } = {},
  signal?: AbortSignal,
) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.targetRole) qs.set("targetRole", params.targetRole);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<{ applications: AccreditationApplicationRow[]; total: number; limit: number; offset: number }>(
    `/admin/accreditation${suffix}`,
    { signal },
  );
}

export function getAccreditationDetail(id: string, signal?: AbortSignal) {
  return apiRequest<{ application: AccreditationApplicationRow }>(`/admin/accreditation/${encodeURIComponent(id)}`, {
    signal,
  });
}

export function getAccreditationDocumentUrl(applicationId: string, docId: string) {
  return apiRequest<{
    documentId: string;
    label: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
    downloadUrl: string;
  }>(`/admin/accreditation/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(docId)}`);
}

export function approveAccreditation(applicationId: string, reviewNote?: string) {
  return apiRequest<{ application: AccreditationApplicationRow }>(
    `/admin/accreditation/${encodeURIComponent(applicationId)}/approve`,
    {
      method: "POST",
      body: JSON.stringify({ reviewNote }),
    },
  );
}

export function rejectAccreditation(applicationId: string, reviewNote: string) {
  return apiRequest<{ application: AccreditationApplicationRow }>(
    `/admin/accreditation/${encodeURIComponent(applicationId)}/reject`,
    {
      method: "POST",
      body: JSON.stringify({ reviewNote }),
    },
  );
}
