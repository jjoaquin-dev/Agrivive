import { and, count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import {
  MAX_LISTING_IMAGE_BYTES,
  MAX_LISTING_MEDIA,
  MAX_LISTING_VIDEO_BYTES,
} from "../../../utils/listing-media";
import { inspectSafeMedia } from "../../../utils/media-safety";
import { OrderError } from "../../../utils/order-types";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import { normalizeUploadedVideo } from "../../../utils/video-transcode";
import { saveSellerProductMediaRecord } from "./seller.product.media.save";

export async function uploadSellerProductMedia(sellerId: string, productId: string, file: File) {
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

  if (rawDetected.mediaType === "image" && file.size > MAX_LISTING_IMAGE_BYTES) {
    throw new OrderError(422, "Photos must be 15 MB or smaller.");
  }
  if (rawDetected.mediaType === "video" && file.size > MAX_LISTING_VIDEO_BYTES) {
    throw new OrderError(422, "Videos must be 50 MB or smaller.");
  }

  const { buffer, detected } = await normalizeUploadedVideo(rawBuffer, rawDetected);
  const [owned] = await db
    .select({ id: sellers_product.id })
    .from(sellers_product)
    .where(and(eq(sellers_product.id, productId), eq(sellers_product.userId, sellerId)))
    .limit(1);
  if (!owned) throw new OrderError(404, "Product not found");

  const [preCount] = await db
    .select({ total: count() })
    .from(listing_media)
    .where(eq(listing_media.productId, productId));
  if (Number(preCount?.total ?? 0) >= MAX_LISTING_MEDIA) {
    throw new OrderError(422, `You can upload at most ${MAX_LISTING_MEDIA} listing photos and videos combined.`);
  }

  const key = `listing-media/${sellerId}/${crypto.randomUUID()}.${detected.ext}`;
  await uploadPrivateObject({ buffer, key, contentType: detected.contentType });

  return saveSellerProductMediaRecord({
    sellerId,
    productId,
    key,
    mediaType: detected.mediaType,
    contentType: detected.contentType,
    sizeBytes: buffer.length,
  });
}
