import { count, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { seller_media } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import { inspectSafeMedia } from "../../../utils/media-safety";
import { normalizeUploadedVideo } from "../../../utils/video-transcode";
import {
  MAX_SELLER_IMAGE_BYTES,
  MAX_SELLER_MEDIA,
  MAX_SELLER_VIDEO_BYTES,
} from "../model/seller.media";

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
  await uploadPrivateObject({
    buffer,
    key,
    contentType: detected.contentType,
  });

  try {
    const result = await db.transaction(async (tx) => {
      await requireVerifiedSeller(tx, sellerId, false);
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${sellerId}), 4)`);
      const [current] = await tx
        .select({ total: count() })
        .from(seller_media)
        .where(eq(seller_media.sellerId, sellerId));
      const existingCount = Number(current?.total ?? 0);
      if (existingCount >= MAX_SELLER_MEDIA) {
        throw new OrderError(422, `You can upload at most ${MAX_SELLER_MEDIA} stall photos and videos combined.`);
      }

      const [created] = await tx
        .insert(seller_media)
        .values({
          sellerId,
          mediaType: detected.mediaType,
          objectKey: key,
          contentType: detected.contentType,
          sizeBytes: buffer.length,
          sortOrder: existingCount,
        })
        .returning();

      if (!created) throw new Error("Failed to save stall media");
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
        createdAt: result.created.createdAt,
      },
      count: result.totalCount,
      maxCount: MAX_SELLER_MEDIA,
    };
  } catch (error) {
    await deleteFromS3(key).catch(() => {});
    throw error;
  }
}
