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

function responseContentTypeForKey(key: string): string | undefined {
  const ext = key.split("?")[0]?.split(".").pop()?.toLowerCase() ?? "";
  return PLAYABLE_VIDEO_TYPES[ext];
}

export async function createPrivateDownloadUrl(key: string, expiresIn = 300) {
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  if (!bucket) throw new Error("AWS_S3_BUCKET_NAME is required");
  const responseContentType = responseContentTypeForKey(key);
  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ...(responseContentType ? { ResponseContentType: responseContentType } : {}),
    }),
    { expiresIn },
  );
}
