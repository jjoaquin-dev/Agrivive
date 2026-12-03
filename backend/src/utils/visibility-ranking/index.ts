import {
  ahpTopsisPolicyVersion,
  rankWithAHPAndTOPSIS,
  type VisibilityCriteria,
} from "../ahp-topsis";

export type VisibilityRankingCandidate = {
  id: string;
  publishedAt: Date;
  criteria: VisibilityCriteria;
};

export type StallVisibilityCandidate = VisibilityRankingCandidate & {
  sellerId: string;
};

export function rankVisibilityCandidates(candidates: VisibilityRankingCandidate[]) {
  const ranking = rankWithAHPAndTOPSIS(candidates.map(({ id, criteria }) => ({ id, criteria })));
  const candidatesById = new Map(candidates.map((candidate) => [candidate.id, candidate]));
  const results = ranking.results.map((result) => ({
    ...result,
    publishedAt: candidatesById.get(result.id)?.publishedAt ?? new Date(0),
  })).sort((left, right) => {
    const scoreDifference = right.score - left.score;
    if (scoreDifference !== 0) return scoreDifference;
    const publishedDifference = right.publishedAt.getTime() - left.publishedAt.getTime();
    return publishedDifference || right.id.localeCompare(left.id);
  }).map((result, index) => ({ ...result, rank: index + 1 }));

  return {
    policyVersion: ahpTopsisPolicyVersion,
    weights: ranking.weights,
    consistencyRatio: ranking.consistencyRatio,
    results,
  };
}

/**
 * Ranks each stall's listings individually first, then ranks only the #1 listing
 * from each stall at the top of the marketplace ahead of all secondary listings.
 */
export function rankStallAndMarketCandidates(candidates: StallVisibilityCandidate[]) {
  const bySeller = new Map<string, StallVisibilityCandidate[]>();
  for (const candidate of candidates) {
    const list = bySeller.get(candidate.sellerId) ?? [];
    list.push(candidate);
    bySeller.set(candidate.sellerId, list);
  }

  const stallMeta = new Map<string, {
    stallRank: number;
    stallTotal: number;
    stallResult: ReturnType<typeof rankVisibilityCandidates>["results"][number];
  }>();
  const topPerStall: StallVisibilityCandidate[] = [];
  const secondary: StallVisibilityCandidate[] = [];
  const candidatesById = new Map(candidates.map((c) => [c.id, c]));

  for (const stallCandidates of bySeller.values()) {
    const stallRanking = rankVisibilityCandidates(stallCandidates);
    stallRanking.results.forEach((res, idx) => {
      stallMeta.set(res.id, { stallRank: res.rank, stallTotal: stallRanking.results.length, stallResult: res });
      const original = candidatesById.get(res.id)!;
      if (idx === 0) topPerStall.push(original);
      else secondary.push(original);
    });
  }

  const marketRanking = rankVisibilityCandidates(topPerStall);
  const secondaryRanking = rankVisibilityCandidates(secondary);
  const hasSecondary = secondaryRanking.results.length > 0;
  const marketTotal = marketRanking.results.length;

  const marketById = new Map(marketRanking.results.map((r) => [r.id, r]));
  const combinedResults = [
    ...marketRanking.results.map((r) => ({
      ...r,
      marketplaceScore: hasSecondary ? Number((0.5 + r.score * 0.5).toFixed(6)) : r.score,
    })),
    ...secondaryRanking.results.map((r) => ({
      ...r,
      marketplaceScore: Number((r.score * 0.499).toFixed(6)),
    })),
  ].map((r, index) => {
    const stall = stallMeta.get(r.id)!;
    const market = marketById.get(r.id) ?? null;
    return {
      ...r,
      overallRank: index + 1,
      stallRank: stall.stallRank,
      stallTotal: stall.stallTotal,
      stallResult: stall.stallResult,
      marketRank: market ? market.rank : null,
      marketTotal,
      marketResult: market,
    };
  });

  return {
    policyVersion: ahpTopsisPolicyVersion,
    weights: marketRanking.weights,
    consistencyRatio: marketRanking.consistencyRatio,
    marketTotal,
    results: combinedResults,
  };
}
