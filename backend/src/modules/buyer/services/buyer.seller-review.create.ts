import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { order_reviews, orders } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { shapeOrderReview } from "../../../utils/review-format";
import { evaluateTrustAction } from "../../../utils/trust/evaluate-action";
import { recordLowRatingIfCounted } from "../../../utils/trust/low-rating";
import { recalculateTrustStanding } from "../../../utils/trust/recalculate";
import { ignoreReviewBomb } from "../../../utils/trust/review-bomb";
import type { BuyerSellerReviewBody } from "../model/buyer.product.review";

/** Separate seller review (service stars + optional comment) without forcing an order-wide produce rating. */
export async function createBuyerSellerReview(buyerId: string, orderId: string, body: BuyerSellerReviewBody) {
  const created = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.buyersId, buyerId)))
      .limit(1);
    if (!order) throw new OrderError(404, "Order not found");
    if (order.status !== "completed") throw new OrderError(409, "Only completed orders can be reviewed");

    const [review] = await tx
      .insert(order_reviews)
      .values({
        orderId,
        buyerId,
        sellerId: order.sellersId,
        rating: body.serviceRating,
        productRating: null,
        review: body.review?.trim() || null,
      })
      .onConflictDoNothing({ target: order_reviews.orderId })
      .returning();

    if (!review) throw new OrderError(409, "Seller review already submitted for this order");
    const bombed = await ignoreReviewBomb(tx, review);
    const [stored] = await tx.select().from(order_reviews).where(eq(order_reviews.id, review.id)).limit(1);
    return {
      review: stored ?? review,
      bombed,
      eventKey: stored?.ignoredAt ? null : await recordLowRatingIfCounted(tx, review),
    };
  });

  if (created.eventKey) {
    await evaluateTrustAction(created.review.sellerId, created.review.orderId, created.eventKey, "low_rating");
  }
  if (created.bombed) {
    await recalculateTrustStanding(created.bombed, "Some ratings were ignored");
  }
  return shapeOrderReview(created.review, null);
}
