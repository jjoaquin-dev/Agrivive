import { describe, expect, test } from "bun:test";
import { createVisibilityCriteria } from "../ahp-topsis";
import { rankStallAndMarketCandidates } from "./index";

const baseDate = new Date("2026-12-01T12:00:00Z");

describe("rankStallAndMarketCandidates", () => {
  test("ranks each stall individually and places each stall's #1 listing at the top of market", () => {
    const candidates = [
      // Stall A has two high-scoring items
      { id: "a1", sellerId: "stall-a", publishedAt: baseDate, criteria: createVisibilityCriteria({ ageHours: 10, basePrice: 100, price: 60, stock: 50, sellerRating: 4.9 }) },
      { id: "a2", sellerId: "stall-a", publishedAt: baseDate, criteria: createVisibilityCriteria({ ageHours: 9, basePrice: 100, price: 65, stock: 45, sellerRating: 4.9 }) },
      // Stall B has one modest item
      { id: "b1", sellerId: "stall-b", publishedAt: baseDate, criteria: createVisibilityCriteria({ ageHours: 1, basePrice: null, price: 50, stock: 5, sellerRating: 2.5 }) },
    ];

    const ranked = rankStallAndMarketCandidates(candidates);
    const byId = new Map(ranked.results.map((r) => [r.id, r]));

    expect(byId.get("a1")?.stallRank).toBe(1);
    expect(byId.get("a1")?.stallTotal).toBe(2);
    expect(byId.get("a2")?.stallRank).toBe(2);
    expect(byId.get("a2")?.stallTotal).toBe(2);
    expect(byId.get("b1")?.stallRank).toBe(1);
    expect(byId.get("b1")?.stallTotal).toBe(1);

    // Only #1 from each stall enters the market tier
    expect(ranked.marketTotal).toBe(2);
    expect(byId.get("a1")?.marketRank).toBe(1);
    expect(byId.get("b1")?.marketRank).toBe(2);
    expect(byId.get("a2")?.marketRank).toBeNull();

    // Market order: stall-a #1 (a1) and stall-b #1 (b1) both appear above secondary item (a2)
    expect(ranked.results.map((r) => r.id)).toEqual(["a1", "b1", "a2"]);
  });
});
