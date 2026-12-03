import { GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { inspectSafeMedia } from "../media-safety";
import { OrderError } from "../order-types";
import { normalizeUploadedVideo } from "../video-transcode";
import { deleteFromS3 } from "./delete-object";
import { getS3Client } from "./index";
import { uploadPrivateObject } from "./private-upload";

const HEAD_RANGE_BYTES = 65_536;
const TAIL_RANGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "gif", "bmp", "tif", "tiff", "heic", "heif", "avif"]);
const ALLOWED_VIDEO_MIMES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/x-m4v": "m4v",
  "video/webm": "webm",
};

export function resolvePresignMediaTarget(params: {
  contentType: string;
  fileName?: string;
  sizeBytes: number;
  maxImageBytes: number;
  maxVideoBytes: number;
}) {
  const mime = (params.contentType || "").split(";")[0]?.trim().toLowerCase() ?? "";
  const rawExt = (params.fileName || "").split("?")[0]?.split(".").pop()?.trim().toLowerCase() ?? "";
  if (mime in ALLOWED_VIDEO_MIMES) {
    if (params.sizeBytes > params.maxVideoBytes) throw new OrderError(422, "Videos must be 50 MB or smaller.");
    const ext = rawExt && Object.values(ALLOWED_VIDEO_MIMES).includes(rawExt) ? rawExt : ALLOWED_VIDEO_MIMES[mime]!;
    return { mediaType: "video" as const, contentType: mime, ext };
  }
  if (mime.startsWith("video/")) {
    throw new OrderError(422, "Unsupported video format. Upload an MP4, MOV, or WebM video.");
  }
  if (!mime.startsWith("image/") || mime === "image/svg+xml") {
    throw new OrderError(422, "Choose a valid photo or video file.");
  }
  if (params.sizeBytes > params.maxImageBytes) throw new OrderError(422, "Photos must be 15 MB or smaller.");
  const extFromMime = mime === "image/jpeg" ? "jpg" : mime.slice("image/".length).replace(/[^a-z0-9]/g, "");
  const ext = rawExt && ALLOWED_IMAGE_EXTS.has(rawExt) ? (rawExt === "jpeg" ? "jpg" : rawExt) : extFromMime || "jpg";
  return { mediaType: "image" as const, contentType: mime, ext };
}

async function readObjectBytes(bucket: string, key: string, range?: string): Promise<Buffer> {
  const res = await getS3Client().send(new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ...(range ? { Range: range } : {}),
  }));
  if (!res.Body) throw new OrderError(400, "Uploaded file could not be read.");
  const bytes = await res.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function createPrivatePresignedUpload(params: {
  key: string;
  contentType: string;
  expiresIn?: number;
}) {
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  if (!bucket) throw new Error("AWS_S3_BUCKET_NAME is required");
  const uploadUrl = await getSignedUrl(
    getS3Client(),
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      ContentType: params.contentType,
    }),
    { expiresIn: params.expiresIn ?? 600 },
  );
  return {
    uploadUrl,
    objectKey: params.key,
    headers: { "Content-Type": params.contentType },
  };
}

export async function verifyPrivateUploadedMedia(params: {
  key: string;
  expectedPrefix: string;
  mimeType?: string;
  maxImageBytes: number;
  maxVideoBytes: number;
}) {
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  if (!bucket) throw new Error("AWS_S3_BUCKET_NAME is required");
  if (!params.key.startsWith(params.expectedPrefix) || params.key.includes("..")) {
    throw new OrderError(400, "Invalid uploaded file reference.");
  }

  let objectKey = params.key;
  try {
    const head = await getS3Client().send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey })).catch(() => null);
    const size = Number(head?.ContentLength ?? 0);
    if (!head || size <= 0) {
      throw new OrderError(400, "Uploaded file was not found or is empty.");
    }
    if (size > params.maxVideoBytes) {
      throw new OrderError(422, "Videos must be 50 MB or smaller.");
    }

    const headRangeEnd = Math.min(size - 1, HEAD_RANGE_BYTES - 1);
    const headBuf = await readObjectBytes(bucket, objectKey, `bytes=0-${headRangeEnd}`);
    const detected = inspectSafeMedia({
      buffer: headBuf,
      mimeType: params.mimeType || head.ContentType,
      fileName: objectKey,
      allowedKinds: ["image", "video"],
    });

    if (detected.mediaType === "image" && size > params.maxImageBytes) {
      throw new OrderError(422, "Photos must be 15 MB or smaller.");
    }

    if (detected.mediaType === "video") {
      const hasFfmpeg = Boolean(Bun.which("ffprobe") && Bun.which("ffmpeg"));
      if (hasFfmpeg) {
        const fullBuffer = size <= headBuf.length ? headBuf : await readObjectBytes(bucket, objectKey);
        const normalized = await normalizeUploadedVideo(fullBuffer, detected);
        if (normalized.buffer !== fullBuffer || normalized.detected.ext !== detected.ext) {
          const nextKey = `${params.expectedPrefix}${crypto.randomUUID()}.${normalized.detected.ext}`;
          await uploadPrivateObject({ buffer: normalized.buffer, key: nextKey, contentType: normalized.detected.contentType });
          await deleteFromS3(objectKey).catch(() => {});
          objectKey = nextKey;
        }
        return { objectKey, detected: normalized.detected, sizeBytes: normalized.buffer.length };
      }
      if (detected.ext === "mp4" && !headBuf.includes(Buffer.from("moov"))) {
        const tailStart = Math.max(0, size - TAIL_RANGE_BYTES);
        const tailBuf = tailStart === 0 ? headBuf : await readObjectBytes(bucket, objectKey, `bytes=${tailStart}-${size - 1}`);
        if (!tailBuf.includes(Buffer.from("moov"))) {
          throw new OrderError(422, "Unsupported or corrupted video file. Upload a valid MP4 or WebM video.");
        }
      }
    }

    return { objectKey, detected, sizeBytes: size };
  } catch (error) {
    await deleteFromS3(objectKey).catch(() => {});
    throw error;
  }
}
