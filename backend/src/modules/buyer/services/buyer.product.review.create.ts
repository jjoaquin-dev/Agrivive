import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { ordered_items, orders, product_reviews } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { shapeProductReview } from "../../../utils/product-review-format";
import type { BuyerProductReviewBody } from "../model/buyer.product.review";

export async function createBuyerProductReview(
  buyerId: string,
  productId: string,
  body: BuyerProductReviewBody,
) {
  const created = await db.transaction(async (tx) => {
    const conditions = [
      eq(orders.buyersId, buyerId),
      eq(ordered_items.productId, productId),
    ];
    if (body.orderItemId) conditions.push(eq(ordered_items.id, body.orderItemId));
    if (body.orderId) conditions.push(eq(orders.id, body.orderId));

    const candidates = await tx
      .select({
        orderItemId: ordered_items.id,
        orderId: orders.id,
        sellerId: orders.sellersId,
        orderStatus: orders.status,
        existingReviewId: product_reviews.id,
      })
      .from(ordered_items)
      .innerJoin(orders, eq(orders.id, ordered_items.ordersId))
      .leftJoin(product_reviews, eq(product_reviews.orderItemId, ordered_items.id))
      .where(and(...conditions))
      .orderBy(desc(orders.completedAt), desc(orders.createdAt));

    if (!candidates.length) {
      throw new OrderError(403, "Only buyers with a completed purchase of this produce can review it");
    }

    const completed = candidates.filter((c) => c.orderStatus === "completed");
    if (!completed.length) {
      throw new OrderError(409, "Only completed orders can be reviewed");
    }

    const unreviewed = completed.find((c) => !c.existingReviewId);
    if (!unreviewed) {
      throw new OrderError(409, "You already reviewed this purchased item");
    }

    const [inserted] = await tx
      .insert(product_reviews)
      .values({
        orderId: unreviewed.orderId,
        orderItemId: unreviewed.orderItemId,
        productId,
        buyerId,
        sellerId: unreviewed.sellerId,
        rating: body.rating,
        review: body.review?.trim() || null,
      })
      .onConflictDoNothing({ target: product_reviews.orderItemId })
      .returning();

    if (!inserted) {
      throw new OrderError(409, "You already reviewed this purchased item");
    }
    return inserted;
  });

  return shapeProductReview(created, []);
}
