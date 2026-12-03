import { apiFetch } from "../../../api/client";
import {
  MAX_MEDIA_IMAGE_BYTES,
  MAX_MEDIA_VIDEO_BYTES,
  type PickedUploadMedia,
  uploadMediaFile,
  type UploadMediaOptions,
} from "../../../api/uploadMediaFile";
import type { ListingMediaItem, StagedListingMediaItem } from "../types";

export const MAX_LISTING_MEDIA = 9;
export const MAX_LISTING_IMAGE_BYTES = MAX_MEDIA_IMAGE_BYTES;
export const MAX_LISTING_VIDEO_BYTES = MAX_MEDIA_VIDEO_BYTES;

export type PickedListingMedia = PickedUploadMedia;

export function stageProductMedia(
  asset: PickedListingMedia,
  options?: UploadMediaOptions,
): Promise<StagedListingMediaItem> {
  return uploadMediaFile<StagedListingMediaItem>("/seller/product-media", asset, "produce", options);
}

export function uploadProductMedia(
  productId: string,
  asset: PickedListingMedia,
  options?: UploadMediaOptions,
): Promise<{ item: ListingMediaItem; count: number; maxCount: number }> {
  return uploadMediaFile(`/seller/products/${encodeURIComponent(productId)}/media`, asset, "produce", options);
}

export function reorderProductMedia(productId: string, mediaIds: string[]): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/seller/products/${encodeURIComponent(productId)}/media/reorder`, {
    method: "PATCH",
    body: JSON.stringify({ mediaIds }),
  });
}

export function deleteProductMedia(
  productId: string,
  mediaId: string,
): Promise<{ deletedId: string; count: number; maxCount: number }> {
  return apiFetch<{ deletedId: string; count: number; maxCount: number }>(
    `/seller/products/${encodeURIComponent(productId)}/media/${encodeURIComponent(mediaId)}`,
    { method: "DELETE" },
  );
}
