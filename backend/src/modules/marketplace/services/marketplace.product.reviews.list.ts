import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "../../../db";
import { order_reviews, product_reviews, sellers_product, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { readProductReviewPhotosMap } from "../../../utils/product-review-format";
import { formatReviewBuyerName } from "../../../utils/review-format";
import { reviewPhotoUrl } from "../../../utils/review-photo";

/** Reviews for a product: per-item product reviews (multi-photo) + legacy order-level produce ratings. */
export async function listMarketplaceProductReviews(productId: string) {
  const [product] = await db
    .select({ id: sellers_product.id })
    .from(sellers_product)
    .where(eq(sellers_product.id, productId))
    .limit(1);
  if (!product) throw new OrderError(404, "Marketplace product not found");

  const [summaryResult, itemRows, legacyRows] = await Promise.all([
    db.execute(sql`
      select
        count(*)::int as count,
        round(avg(rating)::numeric, 1)::text as average,
        count(case when rating = 5 then 1 end)::int as star5,
        count(case when rating = 4 then 1 end)::int as star4,
        count(case when rating = 3 then 1 end)::int as star3,
        count(case when rating = 2 then 1 end)::int as star2,
        count(case when rating = 1 then 1 end)::int as star1
      from (
        select rating
        from product_reviews
        where ignored_at is null and product_id = ${productId}::uuid
        union all
        select order_reviews.product_rating as rating
        from order_reviews
        where order_reviews.product_rating is not null and order_reviews.ignored_at is null
          and exists (select 1 from ordered_items where ordered_items.orders_id = order_reviews.order_id and ordered_items.product_id = ${productId}::uuid)
          and not exists (select 1 from product_reviews pr where pr.order_id = order_reviews.order_id and pr.product_id = ${productId}::uuid)
      ) as all_reviews
    `),
    db
      .select({
        id: product_reviews.id,
        rating: product_reviews.rating,
        review: product_reviews.review,
        sellerResponse: product_reviews.sellerResponse,
        createdAt: product_reviews.createdAt,
        buyerName: user.name,
      })
      .from(product_reviews)
      .leftJoin(user, eq(user.id, product_reviews.buyerId))
      .where(and(eq(product_reviews.productId, productId), isNull(product_reviews.ignoredAt)))
      .orderBy(desc(product_reviews.createdAt))
      .limit(20),
    db
      .select({
        id: order_reviews.id,
        rating: order_reviews.productRating,
        review: order_reviews.review,
        photoKey: order_reviews.photoKey,
        sellerResponse: order_reviews.sellerResponse,
        createdAt: order_reviews.createdAt,
        buyerName: user.name,
      })
      .from(order_reviews)
      .leftJoin(user, eq(user.id, order_reviews.buyerId))
      .where(
        and(
          isNotNull(order_reviews.productRating),
          isNull(order_reviews.ignoredAt),
          sql`exists (select 1 from ordered_items where ordered_items.orders_id = ${order_reviews.orderId} and ordered_items.product_id = ${productId})`,
          sql`not exists (select 1 from product_reviews pr where pr.order_id = ${order_reviews.orderId} and pr.product_id = ${productId})`,
        ),
      )
      .orderBy(desc(order_reviews.createdAt))
      .limit(10),
  ]);

  const [itemPhotosMap, legacyPhotoUrls] = await Promise.all([
    readProductReviewPhotosMap(itemRows.map((r) => r.id)),
    Promise.all(legacyRows.map((r) => reviewPhotoUrl(r.photoKey))),
  ]);

  const combined = [
    ...itemRows.map((row) => {
      const photos = itemPhotosMap.get(row.id) ?? [];
      const photoUrls = photos.map((p) => p.url);
      return {
        id: row.id,
        rating: row.rating,
        review: row.review,
        photoUrl: photoUrls[0] ?? null,
        photoUrls,
        sellerResponse: row.sellerResponse,
        createdAt: row.createdAt,
        buyerName: formatReviewBuyerName(row.buyerName),
      };
    }),
    ...legacyRows.map((row, index) => {
      const url = legacyPhotoUrls[index] ?? null;
      return {
        id: row.id,
        rating: row.rating!,
        review: row.review,
        photoUrl: url,
        photoUrls: url ? [url] : [],
        sellerResponse: row.sellerResponse,
        createdAt: row.createdAt,
        buyerName: formatReviewBuyerName(row.buyerName),
      };
    }),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 20);

  const summary = summaryResult.rows[0] as
    | { count: number; average: string | null; star5: number; star4: number; star3: number; star2: number; star1: number }
    | undefined;

  return {
    productId,
    count: Number(summary?.count ?? 0),
    average: summary?.average ?? null,
    breakdown: {
      5: Number(summary?.star5 ?? 0),
      4: Number(summary?.star4 ?? 0),
      3: Number(summary?.star3 ?? 0),
      2: Number(summary?.star2 ?? 0),
      1: Number(summary?.star1 ?? 0),
    },
    reviews: combined.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  };
}
