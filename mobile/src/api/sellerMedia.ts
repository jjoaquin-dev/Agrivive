import { File } from "expo-file-system";
import { shrinkImage } from "../utils/shrinkImage";
import { apiFetch, UPLOAD_TIMEOUT_MS } from "./client";

export const MAX_SELLER_MEDIA = 9;
export const MAX_SELLER_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_SELLER_VIDEO_BYTES = 50 * 1024 * 1024;
const VIDEO_UPLOAD_TIMEOUT_MS = 120_000;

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

export interface PickedSellerMedia {
  uri: string;
  type?: "image" | "video" | "livePhoto" | "pairedVideo" | null;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
}

const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|3gp|3g2|mkv|avi|mpeg|mpg|ogv|flv|wmv)(\?.*)?$/i;
const ALLOWED_VIDEO_EXTS = new Set(["mp4", "mov", "m4v", "webm"]);
const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/quicktime", "video/x-m4v", "video/webm"]);
const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  tif: "image/tiff",
  tiff: "image/tiff",
  heic: "image/heic",
  heif: "image/heif",
  avif: "image/avif",
  mp4: "video/mp4",
  m4v: "video/x-m4v",
  mov: "video/quicktime",
  webm: "video/webm",
};

function inferExt(nameOrUri: string): string {
  const clean = nameOrUri.split("?")[0]?.trim().toLowerCase() ?? "";
  const dot = clean.lastIndexOf(".");
  return dot >= 0 && dot < clean.length - 1 ? clean.slice(dot + 1) : "";
}

export function fetchSellerMedia(): Promise<SellerMediaListResponse> {
  return apiFetch<SellerMediaListResponse>("/seller/media");
}

export async function uploadSellerMedia(asset: PickedSellerMedia): Promise<{
  item: SellerMediaItem;
  count: number;
  maxCount: number;
}> {
  const rawMime = (asset.mimeType || "").split(";")[0]?.trim().toLowerCase() ?? "";
  const nameOrUri = asset.fileName || asset.uri || "";
  const isVideo =
    asset.type === "video" ||
    asset.type === "pairedVideo" ||
    rawMime.startsWith("video/") ||
    VIDEO_EXT_RE.test(nameOrUri);

  if (isVideo && typeof asset.fileSize === "number" && asset.fileSize > MAX_SELLER_VIDEO_BYTES) {
    throw new Error("Videos must be 50 MB or smaller.");
  }

  const finalUri = isVideo ? asset.uri : await shrinkImage(asset.uri);
  const wasConvertedToJpeg = !isVideo && finalUri !== asset.uri;

  if (!isVideo && !wasConvertedToJpeg && typeof asset.fileSize === "number" && asset.fileSize > MAX_SELLER_IMAGE_BYTES) {
    throw new Error("Photos must be 15 MB or smaller.");
  }

  const originalExt = inferExt(nameOrUri);
  if (isVideo) {
    const extAllowed = !originalExt || ALLOWED_VIDEO_EXTS.has(originalExt);
    const mimeAllowed = !rawMime || ALLOWED_VIDEO_MIMES.has(rawMime);
    if (!extAllowed || !mimeAllowed) {
      throw new Error("Unsupported video format. Choose an MP4, MOV, or WebM video.");
    }
  }
  const finalType = wasConvertedToJpeg
    ? "image/jpeg"
    : rawMime || MIME_BY_EXT[originalExt] || (isVideo ? "video/mp4" : "image/jpeg");

  const defaultName = isVideo
    ? `stall-video.${originalExt || "mp4"}`
    : `stall-photo.${wasConvertedToJpeg ? "jpg" : originalExt || "jpg"}`;
  const rawName = asset.fileName || defaultName;
  const finalName = wasConvertedToJpeg && !/\.jpe?g$/i.test(rawName) ? `${rawName}.jpg` : rawName;

  const form = new FormData();
  if (finalUri.startsWith("file://")) {
    form.append("file", new File(finalUri));
  } else {
    const response = await fetch(finalUri);
    const blob = await response.blob();
    form.append("file", blob, finalName);
  }

  return apiFetch<{ item: SellerMediaItem; count: number; maxCount: number }>(
    "/seller/media",
    {
      method: "POST",
      body: form,
    },
    isVideo ? VIDEO_UPLOAD_TIMEOUT_MS : UPLOAD_TIMEOUT_MS,
  );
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
