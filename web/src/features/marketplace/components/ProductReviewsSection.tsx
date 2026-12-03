"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getProductReviewEligibility } from "@/src/features/orders/api/orders";
import { ApiError, isAbortError } from "@/src/lib/api";
import { authClient } from "@/src/lib/auth-client";
import { getProductReviews } from "../api/marketplace";
import type { ProductReviewEligibility, ProductReviewsResponse } from "../types";
import { ProductReviewInlineForm } from "./ProductReviewInlineForm";
import { ReviewFeedList } from "./ReviewFeedList";
import { ReviewSummaryCard } from "./ReviewSummaryCard";

export function ProductReviewsSection({ productId }: { productId: string }) {
  const { data: session } = authClient.useSession();
  const roles = ((session?.user as { role?: string[] } | undefined)?.role) ?? [];
  const isBuyer = Boolean(session?.user && roles.includes("buyer"));

  const [data, setData] = useState<ProductReviewsResponse | null>(null);
  const [eligibility, setEligibility] = useState<ProductReviewEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [notesOnly, setNotesOnly] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const reviews = await getProductReviews(productId, signal);
      setData(reviews);
      if (isBuyer) {
        const elig = await getProductReviewEligibility(productId, signal).catch(() => null);
        if (!signal?.aborted) setEligibility(elig);
      } else {
        setEligibility(null);
      }
    } catch (reason) {
      if (isAbortError(reason)) return;
      setError(reason instanceof ApiError ? reason.message : "We could not load product reviews.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [isBuyer, productId]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <section id="product-reviews" aria-labelledby="product-reviews-heading" className="space-y-5 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="product-reviews-heading" className="font-heading text-xl font-bold tracking-tight text-agrivive-ink">
            Product ratings and reviews
          </h2>
          <p className="mt-0.5 text-sm text-neutral-600">
            Produce freshness and quality feedback from buyers who picked up this item.
          </p>
        </div>
        {eligibility?.canReview && !showForm ? (
          <Button type="button" onClick={() => setShowForm(true)} className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-sm font-semibold text-white">
            Rate this produce
          </Button>
        ) : null}
      </div>

      {showForm && eligibility ? (
        <ProductReviewInlineForm
          productId={productId}
          eligibility={eligibility}
          onSubmitted={async () => { setShowForm(false); await load(); }}
          onCancel={() => setShowForm(false)}
        />
      ) : null}

      {loading ? (
        <div className="space-y-4" aria-label="Loading product reviews">
          <Skeleton className="h-32 rounded-2xl border border-agrivive-line bg-white" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-44 rounded-2xl border border-agrivive-line bg-white" />
            <Skeleton className="h-44 rounded-2xl border border-agrivive-line bg-white" />
          </div>
        </div>
      ) : error ? (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription>{error}</AlertDescription>
          <Button type="button" variant="outline" className="mt-3 rounded-xl border-agrivive-line" onClick={() => void load()}>
            Try again
          </Button>
        </Alert>
      ) : data?.count ? (
        <div className="space-y-4">
          <ReviewSummaryCard
            average={data.average}
            count={data.count}
            breakdown={data.breakdown}
            singular="rating"
            starFilter={starFilter}
            onSelectStar={setStarFilter}
            notesOnly={notesOnly}
            onToggleNotesOnly={() => setNotesOnly((v) => !v)}
            notesCount={data.reviews.filter((r) => Boolean(r.review?.trim() || r.sellerResponse?.trim() || r.photoUrls?.length || r.photoUrl)).length}
          />
          <ReviewFeedList
            reviews={data.reviews
              .filter((r) => {
                const hasNote = Boolean(r.review?.trim() || r.sellerResponse?.trim() || r.photoUrls?.length || r.photoUrl);
                return (starFilter === null || r.rating === starFilter) && (!notesOnly || hasNote);
              })
              .map((r) => ({
                id: r.id,
                buyerName: r.buyerName,
                rating: r.rating,
                review: r.review,
                sellerResponse: r.sellerResponse,
                createdAt: r.createdAt,
                photos: r.photoUrls?.length ? r.photoUrls : (r.photoUrl ? [r.photoUrl] : []),
              }))}
            verifiedLabel="Verified purchase"
            onClearFilters={() => { setStarFilter(null); setNotesOnly(false); }}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-agrivive-line bg-white p-6 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-agrivive-mist text-agrivive-primary">
            <MessageSquare className="size-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-agrivive-ink">No product reviews yet</p>
          <p className="mt-1 text-xs text-neutral-600">Buyers who completed a pickup can rate and review this produce.</p>
        </div>
      )}
    </section>
  );
}
