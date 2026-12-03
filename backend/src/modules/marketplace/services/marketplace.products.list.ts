import { and, desc, eq, gt, gte, ilike, isNotNull, lte, or, sql } from "drizzle-orm";
import { db } from "../../../db";
import { order_reviews, sellers_product, sellers_profile, user, vegetable_catalog } from "../../../db/schema";
import { ahpTopsisPolicyVersion } from "../../../utils/ahp-topsis";
import { resolveVisibilityPolicy } from "../../../utils/visibility-ranking/policy";
import { OrderError } from "../../../utils/order-types";
import { marketplaceVisibilityScoreSql } from "../../../utils/visibility-score";
import type { MarketplaceProductsQuery } from "../model/marketplace.products";
import { marketplaceDistanceExpression } from "./marketplace.distance";
import { hydrateMarketplaceProducts } from "./marketplace.product.cards";
import { marketplaceSellerVisibility } from "./marketplace.visibility";
import { rankMarketplaceProductsWithAHP } from "./marketplace.products.visibility";
import {
  cursorCondition,
  decodeCursor,
  decodeSortCursor,
  encodeCursor,
  encodeSortCursor,
  sortCursorCondition,
  sortOrderBy,
  type MarketplaceSortBy,
} from "./marketplace.products.sort";

const ahpCandidateLimit = 500;

function validateRanges(query: MarketplaceProductsQuery) {
  if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
    throw new OrderError(400, "Minimum price cannot exceed maximum price");
  }
  if (query.minQuantity !== undefined && query.maxQuantity !== undefined && query.minQuantity > query.maxQuantity) {
    throw new OrderError(400, "Minimum quantity cannot exceed maximum quantity");
  }
  const hasLocation = query.latitude !== undefined || query.longitude !== undefined;
  if (hasLocation && (query.latitude === undefined || query.longitude === undefined)) {
    throw new OrderError(400, "Latitude and longitude are required together");
  }
  if (query.radiusKm !== undefined && !hasLocation) {
    throw new OrderError(400, "Latitude, longitude, and radiusKm are required together");
  }
  if (query.sortBy === "nearest" && !hasLocation) {
    throw new OrderError(400, "Latitude and longitude are required for nearest sorting");
  }
}

export async function listMarketplaceProducts(query: MarketplaceProductsQuery) {
  validateRanges(query);
  const sortBy: MarketplaceSortBy = query.sortBy ?? "recommended";
  const isCustomSort = sortBy !== "recommended";
  const cursor = !isCustomSort && query.cursor ? decodeCursor(query.cursor) : null;
  const sortCursor = isCustomSort && query.cursor ? decodeSortCursor(query.cursor, sortBy) : null;
  const evaluatedAt = cursor?.evaluatedAt ?? new Date();
  const since = new Date(evaluatedAt.getTime() - 30 * 24 * 60 * 60 * 1000);
  const policyVersion = resolveVisibilityPolicy(process.env.VISIBILITY_POLICY);
  const useAHP = !isCustomSort && policyVersion === ahpTopsisPolicyVersion;
  const visibilityScore = marketplaceVisibilityScoreSql(evaluatedAt, since);
  const conditions = [
    eq(sellers_product.isActive, true), eq(sellers_product.isMarketable, true),
    gt(sellers_product.productQty, "0"), gt(sellers_product.productPrice, "0"),
    isNotNull(sellers_product.publishedAt), eq(user.isActive, true), eq(user.emailVerified, true),
    marketplaceSellerVisibility(),
  ];
  const search = query.search?.trim();
  if (query.sellerId) conditions.push(eq(sellers_profile.userId, query.sellerId));
  if (search) {
    const pattern = `%${search}%`;
    conditions.push(or(
      ilike(sellers_product.productName, pattern),
      ilike(vegetable_catalog.filipinoName, pattern),
      ilike(vegetable_catalog.englishName, pattern),
      ilike(vegetable_catalog.searchText, pattern),
    )!);
  }
  if (query.productType) conditions.push(eq(sellers_product.productType, query.productType));
  if (query.unit) conditions.push(eq(sellers_product.scalingType, query.unit));
  if (query.minPrice !== undefined) conditions.push(gte(sellers_product.productPrice, query.minPrice.toString()));
  if (query.maxPrice !== undefined) conditions.push(lte(sellers_product.productPrice, query.maxPrice.toString()));
  if (query.minQuantity !== undefined) conditions.push(gte(sellers_product.productQty, query.minQuantity.toString()));
  if (query.maxQuantity !== undefined) conditions.push(lte(sellers_product.productQty, query.maxQuantity.toString()));
  const distanceKm = query.latitude !== undefined && query.longitude !== undefined
    ? marketplaceDistanceExpression(query.latitude, query.longitude) : null;
  if (distanceKm && query.radiusKm !== undefined) conditions.push(lte(distanceKm, query.radiusKm));
  if (cursor && !useAHP) conditions.push(cursorCondition(visibilityScore, cursor));
  if (sortCursor) {
    const cond = sortCursorCondition(sortCursor, distanceKm);
    if (cond) conditions.push(cond);
  }

  const limit = query.limit ?? 20;
  const rows = await db.select({
    id: sellers_product.id, productName: sellers_product.productName, imagUrl: sellers_product.imagUrl,
    description: sellers_product.description, storageTip: sellers_product.storageTip, bestFor: sellers_product.bestFor,
    productPrice: sellers_product.productPrice, basePrice: sellers_product.basePrice,
    priceReductionAmount: sellers_product.priceReductionAmount, priceReductionEnabled: sellers_product.priceReductionEnabled,
    productQty: sellers_product.productQty, originalQty: sellers_product.originalQty, scalingType: sellers_product.scalingType,
    productType: sellers_product.productType, publishedAt: sellers_product.publishedAt, visibilityScore,
    sellerReliability: useAHP ? sql<number>`coalesce((
      select avg(${order_reviews.rating})::double precision from ${order_reviews}
      where ${order_reviews.sellerId} = ${sellers_product.userId} and ${order_reviews.ignoredAt} is null
    ), 2.5)` : sql<number>`2.5`,
    sellerId: sellers_profile.userId, sellerName: user.name, sellerImage: user.image, sellerLastActiveAt: user.lastActiveAt,
    shopName: sellers_profile.shopName, detailAddress: sellers_profile.detailAddress,
    pickupInstructions: sellers_profile.pickupInstructions, latitude: sellers_profile.latitude,
    longitude: sellers_profile.longitude, sellerClosedDate: sellers_profile.closedDate,
    awayStartedAt: sellers_profile.awayStartedAt, awayUntil: sellers_profile.awayUntil,
    distanceKm: distanceKm ?? sql<number | null>`null`,
  }).from(sellers_product).innerJoin(user, eq(user.id, sellers_product.userId))
    .innerJoin(sellers_profile, eq(sellers_profile.userId, sellers_product.userId))
    .leftJoin(vegetable_catalog, eq(vegetable_catalog.id, sellers_product.vegetableCatalogId))
    .where(and(...conditions))
    .orderBy(...(isCustomSort
      ? sortOrderBy(sortBy, distanceKm)
      : useAHP
        ? [desc(sellers_product.publishedAt), desc(sellers_product.id)]
        : [sql`${visibilityScore} desc nulls last`, desc(sellers_product.publishedAt), desc(sellers_product.id)]))
    .limit(useAHP ? ahpCandidateLimit : limit + 1);

  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const ahpRanking = useAHP ? rankMarketplaceProductsWithAHP(rows, evaluatedAt, cursor) : null;
  const orderedRows = ahpRanking ? ahpRanking.orderedRows.map((row) => rowsById.get(row.id)!) : rows;
  const ahpScores = ahpRanking?.scores ?? new Map<string, number>();
  const page = orderedRows.slice(0, limit);
  const products = await hydrateMarketplaceProducts(page, {
    evaluatedAt,
    policyVersion,
    scores: useAHP ? ahpScores : undefined,
  });
  const last = page[page.length - 1];
  let nextCursor: string | null = null;
  if (orderedRows.length > page.length && last && last.publishedAt) {
    if (isCustomSort) {
      const keyVal: string | number | null = sortBy === "lowest_price"
        ? (last.productPrice ? String(last.productPrice) : null)
        : sortBy === "nearest"
          ? (last.distanceKm === null ? null : Number(last.distanceKm))
          : null;
      nextCursor = encodeSortCursor({ sortBy, keyVal, publishedAt: last.publishedAt, id: last.id });
    } else {
      nextCursor = encodeCursor({
        evaluatedAt, id: last.id,
        score: useAHP ? ahpScores.get(last.id) ?? null : last.visibilityScore,
        publishedAt: last.publishedAt,
      });
    }
  }
  return { products, nextCursor, evaluatedAt: evaluatedAt.toISOString() };
}
