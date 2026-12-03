import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getS3Client } from "./index";

const PLAYABLE_VIDEO_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/mp4",
  webm: "video/webm",
  ogv: "video/ogg",
};

const SIGN_WINDOW_MS = 30 * 60_000;

function alignedSigningDate() {
  return new Date(Math.floor(Date.now() / SIGN_WINDOW_MS) * SIGN_WINDOW_MS);
}

function responseContentTypeForKey(key: string): string | undefined {
  const ext = key.split("?")[0]?.split(".").pop()?.toLowerCase() ?? "";
  return PLAYABLE_VIDEO_TYPES[ext];
}

export async function createPrivateDownloadUrl(key: string, expiresIn = 3600) {
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  if (!bucket) throw new Error("AWS_S3_BUCKET_NAME is required");
  const responseContentType = responseContentTypeForKey(key);
  const effectiveExpires = Math.max(expiresIn, 3600) + SIGN_WINDOW_MS / 1000;
  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseCacheControl: "private, max-age=3600",
      ...(responseContentType ? { ResponseContentType: responseContentType } : {}),
    }),
    { expiresIn: effectiveExpires, signingDate: alignedSigningDate() },
  );
}
