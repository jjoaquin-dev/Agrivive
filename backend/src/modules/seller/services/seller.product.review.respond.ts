import { and, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { product_reviews } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { queueBuyerReplyNotice } from "../../../utils/buyer-reply-notice";
import { requireVerifiedSeller } from "../../../utils/seller-access";

export function respondSellerProductReview(sellerId: string, reviewId: string, response: string) {
  return db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
    const [review] = await tx
      .update(product_reviews)
      .set({ sellerResponse: response.trim() })
      .where(
        and(
          eq(product_reviews.id, reviewId),
          eq(product_reviews.sellerId, sellerId),
          isNull(product_reviews.sellerResponse),
        ),
      )
      .returning();

    if (!review) throw new OrderError(404, "Unanswered product review not found");
    await queueBuyerReplyNotice(tx, {
      noticeKey: `review-reply:product:${review.id}`,
      buyerId: review.buyerId,
      orderId: review.orderId,
      kind: "seller_review_reply",
    });
    return review;
  });
}
