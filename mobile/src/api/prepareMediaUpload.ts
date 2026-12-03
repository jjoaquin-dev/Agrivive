import { shrinkImage } from "../utils/shrinkImage";

export const MAX_MEDIA_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_MEDIA_VIDEO_BYTES = 50 * 1024 * 1024;

export interface PickedUploadMedia {
  uri: string;
  type?: "image" | "video" | "livePhoto" | "pairedVideo" | null;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  width?: number | null;
  height?: number | null;
}

const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|3gp|3g2|mkv|avi|mpeg|mpg|ogv|flv|wmv)(\?.*)?$/i;
const ALLOWED_VIDEO_EXTS = new Set(["mp4", "mov", "m4v", "webm"]);
const ALLOWED_VIDEO_MIMES = new Set(["video/mp4", "video/quicktime", "video/x-m4v", "video/webm"]);
const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif",
  bmp: "image/bmp", tif: "image/tiff", tiff: "image/tiff", heic: "image/heic", heif: "image/heif",
  avif: "image/avif", mp4: "video/mp4", m4v: "video/x-m4v", mov: "video/quicktime", webm: "video/webm",
};

function inferExt(nameOrUri: string): string {
  const clean = nameOrUri.split("?")[0]?.trim().toLowerCase() ?? "";
  const dot = clean.lastIndexOf(".");
  return dot >= 0 && dot < clean.length - 1 ? clean.slice(dot + 1) : "";
}

export async function prepareMediaUpload(asset: PickedUploadMedia, prefix: "stall" | "produce") {
  const rawMime = (asset.mimeType || "").split(";")[0]?.trim().toLowerCase() ?? "";
  const nameOrUri = asset.fileName || asset.uri || "";
  const isVideo = asset.type === "video" || asset.type === "pairedVideo" || rawMime.startsWith("video/") || VIDEO_EXT_RE.test(nameOrUri);
  if (isVideo && typeof asset.fileSize === "number" && asset.fileSize > MAX_MEDIA_VIDEO_BYTES) {
    throw new Error("Videos must be 50 MB or smaller.");
  }

  const originalExt = inferExt(nameOrUri);
  if (isVideo && ((originalExt && !ALLOWED_VIDEO_EXTS.has(originalExt)) || (rawMime && !ALLOWED_VIDEO_MIMES.has(rawMime)))) {
    throw new Error("Unsupported video format. Choose an MP4, MOV, or WebM video.");
  }

  const finalUri = isVideo ? asset.uri : await shrinkImage(asset.uri, asset.width, asset.height);
  const wasConvertedToJpeg = !isVideo && finalUri !== asset.uri;
  if (!isVideo && !wasConvertedToJpeg && typeof asset.fileSize === "number" && asset.fileSize > MAX_MEDIA_IMAGE_BYTES) {
    throw new Error("Photos must be 15 MB or smaller.");
  }

  const finalType = wasConvertedToJpeg ? "image/jpeg" : rawMime || MIME_BY_EXT[originalExt] || (isVideo ? "video/mp4" : "image/jpeg");
  const defaultName = isVideo ? `${prefix}-video.${originalExt || "mp4"}` : `${prefix}-photo.${wasConvertedToJpeg ? "jpg" : originalExt || "jpg"}`;
  const rawName = asset.fileName || defaultName;
  const finalName = wasConvertedToJpeg && !/\.jpe?g$/i.test(rawName) ? `${rawName}.jpg` : rawName;
  return { isVideo, finalUri, finalType, finalName, wasConvertedToJpeg };
}
