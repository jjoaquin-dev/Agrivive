import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "../../../db";
import { order_reviews, seller_media, seller_opening_hours, sellers_profile, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { getAvatarDisplayUrl } from "../../../utils/s3-avatar";
import { reviewCounts } from "../../../utils/trust/review-counts";
import { marketplaceSellerVisibility } from "./marketplace.visibility";

const sellerRole = sql`'seller' = ANY(coalesce(${user.role}, ARRAY[]::"role"[]))`;

export async function getMarketplaceSeller(sellerId: string) {
  const [seller] = await db.select({
    id: sellers_profile.userId,
    ownerName: user.name,
    image: user.image,
    shopName: sellers_profile.shopName,
    detailAddress: sellers_profile.detailAddress,
    pickupInstructions: sellers_profile.pickupInstructions,
    latitude: sellers_profile.latitude,
    longitude: sellers_profile.longitude,
  })
    .from(sellers_profile)
    .innerJoin(user, eq(user.id, sellers_profile.userId))
    .where(and(
      eq(sellers_profile.userId, sellerId),
      marketplaceSellerVisibility(),
      eq(sellers_profile.isCurrent, true),
      eq(user.isActive, true),
      eq(user.emailVerified, true),
      sellerRole,
      sql`length(btrim(${sellers_profile.shopName})) > 0`,
      sql`length(btrim(${sellers_profile.detailAddress})) > 0`,
      sql`length(btrim(coalesce(${sellers_profile.phoneNumber}, ''))) >= 7`,
      isNotNull(sellers_profile.latitude),
      isNotNull(sellers_profile.longitude),
    ))
    .limit(1);

  if (!seller) throw new OrderError(404, "Seller storefront not found");
  const [openingHours, mediaRows, [ratingRow], avatarUrl] = await Promise.all([
    db.select({
      weekday: seller_opening_hours.weekday,
      isClosed: seller_opening_hours.isClosed,
      opensMinute: seller_opening_hours.opensMinute,
      closesMinute: seller_opening_hours.closesMinute,
    }).from(seller_opening_hours).where(eq(seller_opening_hours.sellerId, sellerId)),
    db.select().from(seller_media)
      .where(eq(seller_media.sellerId, sellerId))
      .orderBy(asc(seller_media.sortOrder), asc(seller_media.createdAt)),
    db.select({
      count: sql<number>`count(*)::int`,
      average: sql<string>`round(avg(${order_reviews.rating})::numeric, 1)::text`,
    }).from(order_reviews).where(and(eq(order_reviews.sellerId, sellerId), reviewCounts)),
    getAvatarDisplayUrl(seller.image),
  ]);

  const media = await Promise.all(
    mediaRows.map(async (row) => ({
      id: row.id,
      mediaType: row.mediaType as "image" | "video",
      contentType: row.contentType,
      sortOrder: row.sortOrder,
      displayUrl: await createPrivateDownloadUrl(row.objectKey, 3600).catch(() => null),
    })),
  );

  return {
    ...seller,
    openingHours,
    media,
    rating: {
      average: ratingRow?.average ?? null,
      count: Number(ratingRow?.count ?? 0),
    },
    image: avatarUrl,
  };
}
