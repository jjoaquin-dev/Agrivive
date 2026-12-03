import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { order_reviews, trust_events } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { isReviewEditable, reviewEditDays, shapeOrderReview } from "../../../utils/review-format";
import { reviewPhotoUrl } from "../../../utils/review-photo";
import { evaluateTrustAction } from "../../../utils/trust/evaluate-action";
import { recordLowRatingIfCounted } from "../../../utils/trust/low-rating";
import { recalculateTrustStanding } from "../../../utils/trust/recalculate";
import type { BuyerSellerReviewEditBody } from "../model/buyer.product.review";

export async function editBuyerSellerReview(
  buyerId: string,
  orderId: string,
  body: BuyerSellerReviewEditBody,
  now: Date = new Date(),
) {
  if (body.serviceRating === undefined && body.review === undefined) {
    throw new OrderError(400, "Change at least one thing");
  }

  const result = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(order_reviews)
      .where(and(eq(order_reviews.orderId, orderId), eq(order_reviews.buyerId, buyerId)))
      .for("update")
      .limit(1);
    if (!current) throw new OrderError(404, "Seller review not found");
    if (!isReviewEditable(current.createdAt, now)) {
      throw new OrderError(403, `Reviews can only be changed for ${reviewEditDays} days`);
    }

    const [updated] = await tx
      .update(order_reviews)
      .set({
        ...(body.serviceRating !== undefined ? { rating: body.serviceRating } : {}),
        ...(body.review !== undefined ? { review: body.review.trim() || null } : {}),
        updatedAt: now,
      })
      .where(eq(order_reviews.id, current.id))
      .returning();

    let eventKey: string | null = null;
    if (updated!.rating <= 2 && !updated!.ignoredAt) {
      eventKey = await recordLowRatingIfCounted(tx, updated!);
    } else {
      await tx
        .update(trust_events)
        .set({ invalidatedAt: now })
        .where(eq(trust_events.eventKey, `low-rating:${orderId}`));
    }
    return { updated: updated!, eventKey };
  });

  if (result.eventKey) {
    await evaluateTrustAction(result.updated.sellerId, result.updated.orderId, result.eventKey, "low_rating");
  } else if (result.updated.rating > 2) {
    await recalculateTrustStanding(result.updated.sellerId, "A rating was changed");
  }
  return shapeOrderReview(result.updated, await reviewPhotoUrl(result.updated.photoKey));
}
