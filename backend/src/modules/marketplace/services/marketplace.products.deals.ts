import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../../db";
import { sellers_product, sellers_profile, user } from "../../../db/schema";
import { ahpTopsisPolicyVersion } from "../../../utils/ahp-topsis";
import { loadEligibleVisibilityCandidates } from "../../../utils/visibility-ranking/load";
import { rankStallAndMarketCandidates } from "../../../utils/visibility-ranking";
import { hydrateMarketplaceProducts } from "./marketplace.product.cards";

// A deal is priced at most 70% of the base price (30%+ off).
const dealPriceRatio = 0.7;

export async function listMarketplaceDeals(limit: number) {
  const evaluatedAt = new Date();
  const candidates = await loadEligibleVisibilityCandidates(evaluatedAt);
  if (!candidates.length) return { products: [], evaluatedAt: evaluatedAt.toISOString() };

  const ranking = rankStallAndMarketCandidates(candidates.map((candidate) => ({
    id: candidate.cycleId, sellerId: candidate.sellerId, publishedAt: candidate.publishedAt, criteria: candidate.criteria,
  })));
  const productIdByCycle = new Map(candidates.map((candidate) => [candidate.cycleId, candidate.productId]));
  const scoreByProduct = new Map(ranking.results.map((result) => [productIdByCycle.get(result.id)!, result.marketplaceScore]));
  const orderedProductIds = ranking.results.map((result) => productIdByCycle.get(result.id)!);

  const rows = orderedProductIds.length ? await db.select({
    id: sellers_product.id, productName: sellers_product.productName, imagUrl: sellers_product.imagUrl,
    description: sellers_product.description, storageTip: sellers_product.storageTip, bestFor: sellers_product.bestFor,
    productPrice: sellers_product.productPrice, basePrice: sellers_product.basePrice,
    priceReductionAmount: sellers_product.priceReductionAmount, priceReductionEnabled: sellers_product.priceReductionEnabled,
    productQty: sellers_product.productQty, originalQty: sellers_product.originalQty, scalingType: sellers_product.scalingType,
    productType: sellers_product.productType,
    sellerId: sellers_profile.userId, sellerName: user.name, sellerImage: user.image, sellerLastActiveAt: user.lastActiveAt,
    shopName: sellers_profile.shopName, detailAddress: sellers_profile.detailAddress,
    pickupInstructions: sellers_profile.pickupInstructions, latitude: sellers_profile.latitude,
    longitude: sellers_profile.longitude, sellerClosedDate: sellers_profile.closedDate,
    awayStartedAt: sellers_profile.awayStartedAt, awayUntil: sellers_profile.awayUntil,
    distanceKm: sql<null>`null`,
  }).from(sellers_product)
    .innerJoin(user, eq(user.id, sellers_product.userId))
    .innerJoin(sellers_profile, and(eq(sellers_profile.userId, sellers_product.userId), eq(sellers_profile.isCurrent, true)))
    .where(inArray(sellers_product.id, orderedProductIds)) : [];
  const rowsById = new Map(rows.map((row) => [row.id, row]));

  // Keep AHP order; drop anything not priced low enough.
  const deals = orderedProductIds.flatMap((id) => {
    const row = rowsById.get(id);
    if (!row || !row.basePrice || Number(row.productPrice) > Number(row.basePrice) * dealPriceRatio) return [];
    return [row];
  }).slice(0, limit);

  const products = await hydrateMarketplaceProducts(deals, {
    evaluatedAt,
    policyVersion: ahpTopsisPolicyVersion,
    scores: scoreByProduct,
  });
  return { products, evaluatedAt: evaluatedAt.toISOString() };
}
