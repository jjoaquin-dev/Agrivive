import { and, count, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { inspectSafeMedia } from "../../../utils/media-safety";
import { normalizeUploadedVideo } from "../../../utils/video-transcode";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import {
  MAX_LISTING_IMAGE_BYTES,
  MAX_LISTING_MEDIA,
  MAX_LISTING_VIDEO_BYTES,
} from "../../../utils/listing-media";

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

  try {
    const result = await db.transaction(async (tx) => {
      await requireVerifiedSeller(tx, sellerId);
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${productId}), 5)`);
      const [product] = await tx
        .select({ id: sellers_product.id })
        .from(sellers_product)
        .where(and(eq(sellers_product.id, productId), eq(sellers_product.userId, sellerId)))
        .limit(1);
      if (!product) throw new OrderError(404, "Product not found");

      const [current] = await tx
        .select({ total: count() })
        .from(listing_media)
        .where(eq(listing_media.productId, productId));
      const existingCount = Number(current?.total ?? 0);
      if (existingCount >= MAX_LISTING_MEDIA) {
        throw new OrderError(422, `You can upload at most ${MAX_LISTING_MEDIA} listing photos and videos combined.`);
      }

      const [created] = await tx
        .insert(listing_media)
        .values({
          productId,
          sellerId,
          mediaType: detected.mediaType,
          objectKey: key,
          contentType: detected.contentType,
          sizeBytes: buffer.length,
          sortOrder: existingCount,
        })
        .returning();
      if (!created) throw new Error("Failed to save listing media");
      return { created, totalCount: existingCount + 1 };
    });

    const displayUrl = await createPrivateDownloadUrl(result.created.objectKey, 3600).catch(() => null);
    return {
      item: {
        id: result.created.id,
        mediaType: result.created.mediaType as "image" | "video",
        contentType: result.created.contentType,
        sizeBytes: result.created.sizeBytes,
        sortOrder: result.created.sortOrder,
        displayUrl,
        createdAt: result.created.createdAt.toISOString(),
      },
      count: result.totalCount,
      maxCount: MAX_LISTING_MEDIA,
    };
  } catch (error) {
    await deleteFromS3(key).catch(() => {});
    throw error;
  }
}
