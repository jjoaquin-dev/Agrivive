"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, isAbortError } from "@/src/lib/api";
import { getSellerReviews } from "../api/marketplace";
import type { SellerReviewsResponse } from "../types";
import { ReviewFeedList } from "./ReviewFeedList";
import { ReviewSummaryCard } from "./ReviewSummaryCard";

export function SellerReviewsSection({ sellerId }: { sellerId: string }) {
  const [data, setData] = useState<SellerReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [notesOnly, setNotesOnly] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      setData(await getSellerReviews(sellerId, signal));
    } catch (reason) {
      if (isAbortError(reason)) return;
      setError(reason instanceof ApiError ? reason.message : "We could not load seller reviews.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <section id="seller-reviews" aria-labelledby="seller-reviews-heading" className="mt-10 space-y-5 border-t border-agrivive-line pt-8">
      <div>
        <h2 id="seller-reviews-heading" className="font-heading text-2xl font-bold tracking-tight text-agrivive-ink">
          Seller ratings and reviews
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Pickup service, communication, and order accuracy from completed buyer pickups.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4" aria-label="Loading seller reviews">
          <Skeleton className="h-32 rounded-2xl border border-agrivive-line bg-white" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-44 rounded-2xl border border-agrivive-line bg-white" />
            <Skeleton className="h-44 rounded-2xl border border-agrivive-line bg-white" />
          </div>
        </div>
      ) : error ? (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription>{error}</AlertDescription>
          <Button type="button" variant="outline" className="mt-3 min-h-11 rounded-xl border-agrivive-line" onClick={() => void load()}>
            Try again
          </Button>
        </Alert>
      ) : data?.count ? (
        <div className="space-y-4">
          <ReviewSummaryCard
            average={data.average}
            count={data.count}
            breakdown={data.breakdown}
            singular="review"
            starFilter={starFilter}
            onSelectStar={setStarFilter}
            notesOnly={notesOnly}
            onToggleNotesOnly={() => setNotesOnly((v) => !v)}
            notesCount={data.reviews.filter((r) => Boolean(r.review?.trim() || r.sellerResponse?.trim())).length}
          />
          <ReviewFeedList
            reviews={data.reviews
              .filter((r) => (starFilter === null || r.rating === starFilter) && (!notesOnly || Boolean(r.review?.trim() || r.sellerResponse?.trim())))
              .map((r) => ({
                id: r.id,
                buyerName: r.buyerName,
                rating: r.rating,
                review: r.review,
                sellerResponse: r.sellerResponse,
                createdAt: r.createdAt,
              }))}
            verifiedLabel="Verified pickup"
            onClearFilters={() => { setStarFilter(null); setNotesOnly(false); }}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-agrivive-line bg-white p-6 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-agrivive-mist text-agrivive-primary">
            <MessageSquare className="size-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-agrivive-ink">No seller reviews yet</p>
          <p className="mt-1 text-xs text-neutral-600">Buyers can rate this seller after completing a pickup.</p>
        </div>
      )}
    </section>
  );
}
