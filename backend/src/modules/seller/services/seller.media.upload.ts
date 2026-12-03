import { count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { seller_media } from "../../../db/schema";
import { inspectSafeMedia } from "../../../utils/media-safety";
import { OrderError } from "../../../utils/order-types";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import { normalizeUploadedVideo } from "../../../utils/video-transcode";
import {
  MAX_SELLER_IMAGE_BYTES,
  MAX_SELLER_MEDIA,
  MAX_SELLER_VIDEO_BYTES,
} from "../model/seller.media";
import { saveSellerMediaRecord } from "./seller.media.save";

export async function uploadSellerMedia(sellerId: string, file: File) {
  if (!file || file.size <= 0) {
    throw new OrderError(400, "A non-empty photo or video file is required.");
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const rawDetected = inspectSafeMedia({
    buffer: rawBuffer,
    mimeType: file.type,
    fileName: file.name,
    allowedKinds: ["image", "video"],
  });

  if (rawDetected.mediaType === "image" && file.size > MAX_SELLER_IMAGE_BYTES) {
    throw new OrderError(422, "Photos must be 15 MB or smaller.");
  }
  if (rawDetected.mediaType === "video" && file.size > MAX_SELLER_VIDEO_BYTES) {
    throw new OrderError(422, "Videos must be 50 MB or smaller.");
  }

  const { buffer, detected } = await normalizeUploadedVideo(rawBuffer, rawDetected);
  const [preCount] = await db
    .select({ total: count() })
    .from(seller_media)
    .where(eq(seller_media.sellerId, sellerId));
  if (Number(preCount?.total ?? 0) >= MAX_SELLER_MEDIA) {
    throw new OrderError(422, `You can upload at most ${MAX_SELLER_MEDIA} stall photos and videos combined.`);
  }

  const key = `seller-media/${sellerId}/${crypto.randomUUID()}.${detected.ext}`;
  await uploadPrivateObject({ buffer, key, contentType: detected.contentType });

  return saveSellerMediaRecord({
    sellerId,
    key,
    mediaType: detected.mediaType,
    contentType: detected.contentType,
    sizeBytes: buffer.length,
  });
}
