import { and, count, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { product_review_media, product_reviews } from "../../../db/schema";
import { inspectSafeMedia } from "../../../utils/media-safety";
import { OrderError } from "../../../utils/order-types";
import { isReviewEditable, reviewEditDays } from "../../../utils/review-format";
import { readProductReviewPhotosMap, shapeProductReview } from "../../../utils/product-review-format";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import { MAX_PRODUCT_REVIEW_PHOTO_BYTES, MAX_PRODUCT_REVIEW_PHOTOS } from "../model/buyer.product.review";

export async function addBuyerProductReviewPhoto(buyerId: string, reviewId: string, file: File) {
  if (!file || file.size <= 0) {
    throw new OrderError(400, "Use a JPG, PNG, or WebP photo under 5 MB");
  }
  if (file.size > MAX_PRODUCT_REVIEW_PHOTO_BYTES) {
    throw new OrderError(400, "Use a JPG, PNG, or WebP photo under 5 MB");
  }

  const [current] = await db
    .select()
    .from(product_reviews)
    .where(and(eq(product_reviews.id, reviewId), eq(product_reviews.buyerId, buyerId)))
    .limit(1);
  if (!current) throw new OrderError(404, "Product review not found");
  if (!isReviewEditable(current.createdAt)) {
    throw new OrderError(403, `Reviews can only be changed for ${reviewEditDays} days`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = inspectSafeMedia({
    buffer,
    mimeType: file.type,
    fileName: file.name,
    allowedKinds: ["image"],
  });

  const [preCount] = await db
    .select({ total: count() })
    .from(product_review_media)
    .where(eq(product_review_media.reviewId, reviewId));
  if (Number(preCount?.total ?? 0) >= MAX_PRODUCT_REVIEW_PHOTOS) {
    throw new OrderError(422, `You can add at most ${MAX_PRODUCT_REVIEW_PHOTOS} photos to a review.`);
  }

  const key = `private-product-reviews/${reviewId}/${crypto.randomUUID()}.${detected.ext}`;
  await uploadPrivateObject({ buffer, key, contentType: detected.contentType });

  try {
    const savedRow = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${reviewId}), 6)`);
      const [reviewRow] = await tx
        .select()
        .from(product_reviews)
        .where(and(eq(product_reviews.id, reviewId), eq(product_reviews.buyerId, buyerId)))
        .limit(1);
      if (!reviewRow) throw new OrderError(404, "Product review not found");

      const [existing] = await tx
        .select({ total: count() })
        .from(product_review_media)
        .where(eq(product_review_media.reviewId, reviewId));
      const existingCount = Number(existing?.total ?? 0);
      if (existingCount >= MAX_PRODUCT_REVIEW_PHOTOS) {
        throw new OrderError(422, `You can add at most ${MAX_PRODUCT_REVIEW_PHOTOS} photos to a review.`);
      }

      await tx.insert(product_review_media).values({
        reviewId,
        objectKey: key,
        contentType: detected.contentType,
        sizeBytes: file.size,
        sortOrder: existingCount,
      });

      const [updatedReview] = await tx
        .update(product_reviews)
        .set({ updatedAt: new Date() })
        .where(eq(product_reviews.id, reviewId))
        .returning();
      return updatedReview ?? reviewRow;
    });

    const photosMap = await readProductReviewPhotosMap([savedRow.id]);
    return shapeProductReview(savedRow, photosMap.get(savedRow.id) ?? []);
  } catch (error) {
    await deleteFromS3(key).catch(() => {});
    throw error;
  }
}
