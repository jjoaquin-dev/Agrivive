import { apiRequest } from "@/src/lib/api";
import type { AdminMeResponse, FeatureFlagItem } from "../types";

export function getAdminMe(signal?: AbortSignal) {
  return apiRequest<AdminMeResponse>("/admin/me", { signal });
}

export function updateAdminMeProfile(payload: { name: string; phone?: string | null }) {
  return apiRequest<AdminMeResponse>("/admin/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function uploadAdminAvatar(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<{ success: boolean; imageUrl: string }>("/admin/me/avatar", {
    method: "POST",
    body: formData,
  });
}

export function deleteAdminAvatar() {
  return apiRequest<{ success: boolean; imageUrl: null }>("/admin/me/avatar", {
    method: "DELETE",
  });
}

export function getAdminFeatures(signal?: AbortSignal) {
  return apiRequest<{ features: FeatureFlagItem[] }>("/admin/features", { signal });
}
