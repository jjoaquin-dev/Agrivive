import { sql } from "drizzle-orm";
import { db } from "../../db";

export type ProductRating = { average: string | null; count: number };

/**
 * Product stars combine per-item product reviews (`product_reviews`) and legacy order-level
 * produce ratings (`order_reviews.product_rating`, skipped if that order+product already has a `product_reviews` row).
 * Service stars are never part of this.
 */
export async function readProductRatings(productIds: string[]): Promise<Map<string, ProductRating>> {
  const ratings = new Map<string, ProductRating>();
  if (!productIds.length) return ratings;
  const idList = sql.join(productIds.map((id) => sql`${id}::uuid`), sql`, `);
  const result = await db.execute(sql`
    select product_id, count(*)::int as count, round(avg(rating)::numeric, 1)::text as average
    from (
      select product_id, id, rating
      from product_reviews
      where ignored_at is null and product_id in (${idList})
      union all
      select distinct ordered_items.product_id, order_reviews.id, order_reviews.product_rating as rating
      from order_reviews
      inner join ordered_items on ordered_items.orders_id = order_reviews.order_id
      where order_reviews.product_rating is not null and order_reviews.ignored_at is null
        and ordered_items.product_id in (${idList})
        and not exists (
          select 1 from product_reviews pr
          where pr.order_id = order_reviews.order_id and pr.product_id = ordered_items.product_id
        )
    ) as combined_product_stars
    group by product_id
  `);
  for (const row of result.rows as { product_id: string; count: number; average: string }[]) {
    ratings.set(row.product_id, { average: row.average, count: Number(row.count) });
  }
  return ratings;
}
