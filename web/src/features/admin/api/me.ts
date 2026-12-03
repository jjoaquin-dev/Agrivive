import { apiRequest } from "@/src/lib/api";
import type { AdminMeResponse, FeatureFlagItem } from "../types";

export function getAdminMe(signal?: AbortSignal) {
  return apiRequest<AdminMeResponse>("/admin/me", { signal });
}

export function getAdminFeatures(signal?: AbortSignal) {
  return apiRequest<{ features: FeatureFlagItem[] }>("/admin/features", { signal });
}
