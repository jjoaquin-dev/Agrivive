import { and, desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { orders, product_reviews } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { readProductReviewPhotosMap, shapeProductReview } from "../../../utils/product-review-format";

export async function listBuyerOrderItemReviews(buyerId: string, orderId: string) {
  const [order] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.buyersId, buyerId)))
    .limit(1);
  if (!order) throw new OrderError(404, "Order not found");

  const rows = await db
    .select()
    .from(product_reviews)
    .where(and(eq(product_reviews.orderId, orderId), eq(product_reviews.buyerId, buyerId)))
    .orderBy(desc(product_reviews.createdAt));

  const photosByReview = await readProductReviewPhotosMap(rows.map((r) => r.id));
  return {
    reviews: rows.map((row) => shapeProductReview(row, photosByReview.get(row.id) ?? [])),
  };
}
