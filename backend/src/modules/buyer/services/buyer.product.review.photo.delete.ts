import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { product_review_media, product_reviews } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { isReviewEditable, reviewEditDays } from "../../../utils/review-format";
import { readProductReviewPhotosMap, shapeProductReview } from "../../../utils/product-review-format";
import { deleteFromS3 } from "../../../utils/s3/delete-object";

export async function deleteBuyerProductReviewPhoto(
  buyerId: string,
  reviewId: string,
  photoId: string,
) {
  const result = await db.transaction(async (tx) => {
    const [reviewRow] = await tx
      .select()
      .from(product_reviews)
      .where(and(eq(product_reviews.id, reviewId), eq(product_reviews.buyerId, buyerId)))
      .limit(1);
    if (!reviewRow) throw new OrderError(404, "Product review not found");
    if (!isReviewEditable(reviewRow.createdAt)) {
      throw new OrderError(403, `Reviews can only be changed for ${reviewEditDays} days`);
    }

    const [deleted] = await tx
      .delete(product_review_media)
      .where(and(eq(product_review_media.id, photoId), eq(product_review_media.reviewId, reviewId)))
      .returning({ id: product_review_media.id, objectKey: product_review_media.objectKey });

    if (!deleted) throw new OrderError(404, "Review photo not found");

    const [updatedReview] = await tx
      .update(product_reviews)
      .set({ updatedAt: new Date() })
      .where(eq(product_reviews.id, reviewId))
      .returning();

    return { reviewRow: updatedReview ?? reviewRow, objectKey: deleted.objectKey };
  });

  await deleteFromS3(result.objectKey).catch(() => {});
  const photosMap = await readProductReviewPhotosMap([result.reviewRow.id]);
  return shapeProductReview(result.reviewRow, photosMap.get(result.reviewRow.id) ?? []);
}
