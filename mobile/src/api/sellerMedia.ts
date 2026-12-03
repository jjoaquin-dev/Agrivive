import { apiFetch } from "./client";
import {
  MAX_MEDIA_IMAGE_BYTES,
  MAX_MEDIA_VIDEO_BYTES,
  type PickedUploadMedia,
  uploadMediaFile,
  type UploadMediaOptions,
} from "./uploadMediaFile";

export const MAX_SELLER_MEDIA = 9;
export const MAX_SELLER_IMAGE_BYTES = MAX_MEDIA_IMAGE_BYTES;
export const MAX_SELLER_VIDEO_BYTES = MAX_MEDIA_VIDEO_BYTES;

export interface SellerMediaItem {
  id: string;
  mediaType: "image" | "video";
  contentType: string;
  sizeBytes: number;
  sortOrder: number;
  displayUrl: string | null;
  createdAt: string;
}

export interface SellerMediaListResponse {
  items: SellerMediaItem[];
  count: number;
  maxCount: number;
}

export type PickedSellerMedia = PickedUploadMedia;

export function fetchSellerMedia(): Promise<SellerMediaListResponse> {
  return apiFetch<SellerMediaListResponse>("/seller/media");
}

export function uploadSellerMedia(
  asset: PickedSellerMedia,
  options?: UploadMediaOptions,
): Promise<{
  item: SellerMediaItem;
  count: number;
  maxCount: number;
}> {
  return uploadMediaFile("/seller/media", asset, "stall", options);
}

export function deleteSellerMedia(mediaId: string): Promise<{
  deletedId: string;
  count: number;
  maxCount: number;
}> {
  return apiFetch<{ deletedId: string; count: number; maxCount: number }>(
    `/seller/media/${encodeURIComponent(mediaId)}`,
    { method: "DELETE" },
  );
}
