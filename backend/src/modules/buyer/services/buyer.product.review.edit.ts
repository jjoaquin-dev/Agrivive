import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { product_reviews } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { isReviewEditable, reviewEditDays } from "../../../utils/review-format";
import { readProductReviewPhotosMap, shapeProductReview } from "../../../utils/product-review-format";
import type { BuyerProductReviewEditBody } from "../model/buyer.product.review";

export async function editBuyerProductReview(
  buyerId: string,
  reviewId: string,
  body: BuyerProductReviewEditBody,
  now: Date = new Date(),
) {
  if (body.rating === undefined && body.review === undefined) {
    throw new OrderError(400, "Change at least one thing");
  }

  const updated = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(product_reviews)
      .where(and(eq(product_reviews.id, reviewId), eq(product_reviews.buyerId, buyerId)))
      .for("update")
      .limit(1);
    if (!current) throw new OrderError(404, "Product review not found");
    if (!isReviewEditable(current.createdAt, now)) {
      throw new OrderError(403, `Reviews can only be changed for ${reviewEditDays} days`);
    }

    const [saved] = await tx
      .update(product_reviews)
      .set({
        ...(body.rating !== undefined ? { rating: body.rating } : {}),
        ...(body.review !== undefined ? { review: body.review.trim() || null } : {}),
        updatedAt: now,
      })
      .where(eq(product_reviews.id, current.id))
      .returning();

    if (!saved) throw new Error("Failed to update product review");
    return saved;
  });

  const photosMap = await readProductReviewPhotosMap([updated.id]);
  return shapeProductReview(updated, photosMap.get(updated.id) ?? []);
}
