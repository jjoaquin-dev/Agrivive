import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { sellers_product } from "../../../db/schema";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { rankStallAndMarketCandidates } from "../../../utils/visibility-ranking";
import { loadEligibleVisibilityCandidates } from "../../../utils/visibility-ranking/load";

export async function getSellerWeightedSurplusVisibility(sellerId: string) {
  const products = await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
    return tx.select().from(sellers_product).where(eq(sellers_product.userId, sellerId));
  });
  const evaluatedAt = new Date();
  const candidates = await loadEligibleVisibilityCandidates(evaluatedAt);
  const ranking = rankStallAndMarketCandidates(candidates);
  const candidatesByProduct = new Map(candidates.map((candidate) => [candidate.productId, candidate]));
  const resultsByCycle = new Map(ranking.results.map((result) => [result.id, result]));

  return products.map((product) => {
    const candidate = candidatesByProduct.get(product.id);
    const result = candidate ? resultsByCycle.get(candidate.cycleId) : null;
    const base = {
      productId: product.id,
      evaluatedAt: evaluatedAt.toISOString(),
      policyVersion: ranking.policyVersion,
    };
    if (!candidate || !result) {
      let reason = "Listing is not eligible";
      if (!product.isActive) reason = "Listing is archived / inactive";
      else if (!product.isMarketable) reason = "Listing is marked not marketable";
      else if (Number(product.productQty) <= 0) reason = "Stock is zero";
      else if (Number(product.productPrice) <= 0) reason = "Price must be greater than zero";
      return { ...base, score: null, rank: null, reason };
    }
    const displayResult = result.stallTotal === 1 && result.marketResult ? result.marketResult : result.stallResult;
    return {
      ...base,
      score: Number(displayResult.score.toFixed(4)),
      rank: result.stallRank,
      totalRanked: result.stallTotal,
      marketRank: result.marketRank,
      marketTotal: result.marketTotal,
      marketScore: result.marketResult ? Number(result.marketResult.score.toFixed(4)) : null,
      criteria: displayResult.criteria,
      normalizedCriteria: displayResult.normalizedCriteria,
      weights: ranking.weights,
      inputs: {
        postingAge: displayResult.criteria.postingAge,
        priceDrop: displayResult.criteria.priceDrop,
        stockLevel: displayResult.criteria.stockLevel,
        sellerReliability: displayResult.criteria.sellerReliability,
        vegetableKey: candidate.productName,
      },
      distances: {
        toIdeal: Number(displayResult.distanceToIdeal.toFixed(4)),
        toWorst: Number(displayResult.distanceToWorst.toFixed(4)),
      },
    };
  });
}
