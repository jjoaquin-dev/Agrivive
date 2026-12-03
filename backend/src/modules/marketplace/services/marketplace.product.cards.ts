import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "../../../db";
import { order_reviews, seller_opening_hours, seller_visibility_boosts } from "../../../db/schema";
import { readListingMediaMap, resolvePrimaryListingImage } from "../../../utils/listing-media";
import { manilaDateKey, manilaParts } from "../../../utils/pickup/manila";
import { isSellerAway } from "../../../utils/pickup/seller-presence";
import { readProductRatings } from "../../../utils/product-rating";
import { getAvatarDisplayUrl } from "../../../utils/s3-avatar";
import { reviewCounts } from "../../../utils/trust/review-counts";
import type { MarketplaceVisibilityPolicy } from "../../../utils/visibility-ranking/policy";

export type MarketplaceProductCardRow = {
  id: string;
  productName: string;
  imagUrl: string | null;
  description: string | null;
  storageTip: string | null;
  bestFor: string | null;
  productPrice: string | number | null;
  basePrice: string | number | null;
  priceReductionAmount: string | number | null;
  priceReductionEnabled: boolean;
  productQty: string | number | null;
  originalQty: string | number | null;
  scalingType: string;
  productType: string;
  visibilityScore?: number | null;
  sellerId: string;
  sellerName: string;
  sellerImage: string | null;
  sellerLastActiveAt: Date | null;
  shopName: string;
  detailAddress: string;
  pickupInstructions: string | null;
  latitude: number | null;
  longitude: number | null;
  sellerClosedDate: string | null;
  awayStartedAt: Date | null;
  awayUntil: Date | null;
  distanceKm: number | string | null;
};

export async function hydrateMarketplaceProducts(
  rows: MarketplaceProductCardRow[],
  options: {
    evaluatedAt: Date;
    policyVersion: MarketplaceVisibilityPolicy;
    scores?: Map<string, number>;
  },
) {
  if (!rows.length) return [];
  const { evaluatedAt, policyVersion, scores } = options;
  const productIds = rows.map((row) => row.id);
  const sellerAvatarSource = new Map<string, string | null>();
  for (const row of rows) {
    if (!sellerAvatarSource.has(row.sellerId)) sellerAvatarSource.set(row.sellerId, row.sellerImage);
  }
  const sellerIds = [...sellerAvatarSource.keys()];
  const todayKey = manilaDateKey(evaluatedAt);
  const today = manilaParts(evaluatedAt);

  const [ratingsByProduct, mediaByProduct, sellerRatingRows, openingRows, dropRows, avatarPairs] = await Promise.all([
    readProductRatings(productIds),
    readListingMediaMap(productIds),
    db.select({
      sellerId: order_reviews.sellerId,
      count: sql<number>`count(*)::int`,
      average: sql<string>`round(avg(${order_reviews.rating})::numeric, 1)::text`,
    }).from(order_reviews)
      .where(and(inArray(order_reviews.sellerId, sellerIds), reviewCounts))
      .groupBy(order_reviews.sellerId),
    db.select({
      sellerId: seller_opening_hours.sellerId,
      isClosed: seller_opening_hours.isClosed,
      opensMinute: seller_opening_hours.opensMinute,
      closesMinute: seller_opening_hours.closesMinute,
    }).from(seller_opening_hours)
      .where(and(inArray(seller_opening_hours.sellerId, sellerIds), eq(seller_opening_hours.weekday, today.weekday))),
    db.select({
      productId: seller_visibility_boosts.productId,
      dueAt: sql<Date | null>`min(${seller_visibility_boosts.followUpDueAt})`,
    }).from(seller_visibility_boosts)
      .where(and(inArray(seller_visibility_boosts.productId, productIds), isNotNull(seller_visibility_boosts.followUpDueAt)))
      .groupBy(seller_visibility_boosts.productId),
    Promise.all(sellerIds.map(async (sellerId) => [
      sellerId,
      await getAvatarDisplayUrl(sellerAvatarSource.get(sellerId) ?? null).catch(() => null),
    ] as const)),
  ]);

  const sellerRatings = new Map(sellerRatingRows.map((row) => [row.sellerId, { average: row.average, count: Number(row.count) }]));
  const hoursBySeller = new Map(openingRows.map((row) => [row.sellerId, row]));
  const dropsByProduct = new Map(dropRows.map((row) => [row.productId, row.dueAt]));
  const avatarsBySeller = new Map(avatarPairs);

  return Promise.all(rows.map(async (row) => {
    const media = mediaByProduct.get(row.id) ?? [];
    const imageUrl = await resolvePrimaryListingImage(media, row.imagUrl, row.sellerId);
    const mediaCount = media.length > 0 ? media.length : imageUrl ? 1 : 0;
    const rawScore = scores ? (scores.get(row.id) ?? null) : row.visibilityScore;
    const visibilityScore = rawScore === null || rawScore === undefined ? null : Number(rawScore);
    const rating = ratingsByProduct.get(row.id);
    const sellerRating = sellerRatings.get(row.sellerId);
    const todayHours = hoursBySeller.get(row.sellerId);
    const closedToday = row.sellerClosedDate === todayKey || Boolean(todayHours?.isClosed);
    const away = isSellerAway(row.sellerLastActiveAt, evaluatedAt)
      || Boolean(row.awayStartedAt && (!row.awayUntil || row.awayUntil > evaluatedAt));
    const openNow = closedToday
      ? false
      : todayHours
        ? today.minute >= todayHours.opensMinute && today.minute < todayHours.closesMinute
        : null;
    const dropDueAt = Number(row.priceReductionAmount ?? 0) > 0 && row.priceReductionEnabled
      ? (dropsByProduct.get(row.id) ?? null)
      : null;

    return {
      id: row.id,
      productName: row.productName,
      imageUrl,
      mediaCount,
      description: row.description,
      storageTip: row.storageTip,
      bestFor: row.bestFor,
      productPrice: row.productPrice,
      basePrice: row.basePrice,
      priceReductionAmount: row.priceReductionAmount,
      priceReductionEnabled: row.priceReductionEnabled,
      nextPriceReductionAt: dropDueAt ? new Date(dropDueAt).toISOString() : null,
      productQty: row.productQty,
      originalQty: row.originalQty,
      scalingType: row.scalingType,
      productType: row.productType,
      availability: Number(row.productQty ?? 0) > 0 ? "available" : "sold_out",
      visibilityScore: visibilityScore === null ? null : Number(visibilityScore.toFixed(4)),
      visibilityPolicyVersion: policyVersion,
      averageRating: rating?.average ?? null,
      reviewCount: rating?.count ?? 0,
      seller: {
        id: row.sellerId,
        name: row.sellerName,
        image: avatarsBySeller.get(row.sellerId) ?? null,
        shopName: row.shopName,
        detailAddress: row.detailAddress,
        pickupInstructions: row.pickupInstructions,
        latitude: row.latitude,
        longitude: row.longitude,
        distanceKm: row.distanceKm === null ? null : Number(row.distanceKm),
        rating: sellerRating?.average ?? null,
        reviewCount: sellerRating?.count ?? 0,
        away,
        closedToday,
        openNow,
      },
    };
  }));
}
