import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "../../../db";
import { ordered_items, orders, product_reviews } from "../../../db/schema";
import { readProductReviewPhotosMap, shapeProductReview } from "../../../utils/product-review-format";

export async function readBuyerProductReviewEligibility(buyerId: string, productId: string) {
  const eligibleRows = await db
    .select({
      orderItemId: ordered_items.id,
      orderId: orders.id,
      completedAt: orders.completedAt,
      existingReviewId: product_reviews.id,
    })
    .from(ordered_items)
    .innerJoin(orders, eq(orders.id, ordered_items.ordersId))
    .leftJoin(product_reviews, eq(product_reviews.orderItemId, ordered_items.id))
    .where(
      and(
        eq(orders.buyersId, buyerId),
        eq(orders.status, "completed"),
        eq(ordered_items.productId, productId),
        isNull(product_reviews.id),
      ),
    )
    .orderBy(desc(orders.completedAt), desc(orders.createdAt))
    .limit(1);

  const existingRows = await db
    .select()
    .from(product_reviews)
    .where(and(eq(product_reviews.buyerId, buyerId), eq(product_reviews.productId, productId)))
    .orderBy(desc(product_reviews.createdAt))
    .limit(1);

  const latestExisting = existingRows[0];
  const photosMap = latestExisting ? await readProductReviewPhotosMap([latestExisting.id]) : new Map();

  return {
    canReview: eligibleRows.length > 0,
    eligibleOrderItemId: eligibleRows[0]?.orderItemId ?? null,
    eligibleOrderId: eligibleRows[0]?.orderId ?? null,
    existingReview: latestExisting
      ? shapeProductReview(latestExisting, photosMap.get(latestExisting.id) ?? [])
      : null,
  };
}
