import { OrderError } from "../../../utils/order-types";
import { db } from "../../../db";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { inspectSafeMedia } from "../../../utils/media-safety";
import { normalizeUploadedVideo } from "../../../utils/video-transcode";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { MAX_LISTING_IMAGE_BYTES, MAX_LISTING_VIDEO_BYTES } from "../../../utils/listing-media";

export async function stageSellerProductMedia(sellerId: string, file: File) {
  if (!file || file.size <= 0) {
    throw new OrderError(400, "A non-empty photo or video file is required.");
  }

  await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
  });

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const rawDetected = inspectSafeMedia({
    buffer: rawBuffer,
    mimeType: file.type,
    fileName: file.name,
    allowedKinds: ["image", "video"],
  });

  if (rawDetected.mediaType === "image" && file.size > MAX_LISTING_IMAGE_BYTES) {
    throw new OrderError(422, "Photos must be 15 MB or smaller.");
  }
  if (rawDetected.mediaType === "video" && file.size > MAX_LISTING_VIDEO_BYTES) {
    throw new OrderError(422, "Videos must be 50 MB or smaller.");
  }

  const { buffer, detected } = await normalizeUploadedVideo(rawBuffer, rawDetected);
  const objectKey = `listing-media/${sellerId}/${crypto.randomUUID()}.${detected.ext}`;
  await uploadPrivateObject({
    buffer,
    key: objectKey,
    contentType: detected.contentType,
  });

  const displayUrl = await createPrivateDownloadUrl(objectKey, 3600).catch(() => null);
  return {
    objectKey,
    mediaType: detected.mediaType,
    contentType: detected.contentType,
    sizeBytes: buffer.length,
    displayUrl,
  };
}
