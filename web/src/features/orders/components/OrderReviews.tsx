"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RatingStars } from "@/src/components/RatingStars";
import type { BuyerOrder, BuyerOrderReview } from "@/src/features/marketplace/types";
import { ApiError, isAbortError } from "@/src/lib/api";
import { formatDate } from "@/src/lib/format";
import { getBuyerOrderReview } from "../api/orders";
import { OrderGeneralReviewForm } from "./OrderGeneralReviewForm";

export function OrderReviews({ order }: { order: BuyerOrder }) {
  const [review, setReview] = useState<BuyerOrderReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError("");
    try {
      const existing = await getBuyerOrderReview(order.id, signal).catch((reason: unknown) => {
        if (reason instanceof ApiError && reason.status === 404) return null;
        throw reason;
      });
      setReview(existing);
      setEditing(!existing);
    } catch (reason) {
      if (signal?.aborted || isAbortError(reason)) return;
      setLoadError(reason instanceof ApiError ? reason.message : "We could not load your review.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [order.id]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  if (loading) return <Skeleton className="h-56 rounded-2xl border border-agrivive-line bg-white" aria-label="Loading review form" />;
  if (loadError) {
    return (
      <Alert variant="destructive" className="rounded-2xl bg-white">
        <AlertDescription>{loadError}</AlertDescription>
        <Button type="button" variant="outline" className="mt-3 min-h-11 rounded-xl" onClick={() => void load()}>Try again</Button>
      </Alert>
    );
  }

  const itemSummary = order.items.map((item) => item.productName).join(", ");
  const canEdit = review ? new Date(review.editableUntil).getTime() > Date.now() : true;

  return (
    <section aria-labelledby="order-reviews-heading" className="space-y-4">
      <div>
        <h2 id="order-reviews-heading" className="font-heading text-xl font-bold text-agrivive-ink">Rate this stall pickup</h2>
        <p className="mt-1 text-sm text-neutral-600">
          One general rating covers both the stall and all produce in this order ({itemSummary}).
        </p>
      </div>

      <div className="rounded-2xl border border-agrivive-line bg-white p-5">
        {review && !editing ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-neutral-600">Produce quality overall</p>
                <div className="mt-1.5">
                  {review.productRating ? <RatingStars rating={review.productRating} /> : <span className="text-xs text-neutral-600">Not rated</span>}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-600">Seller pickup service</p>
                <div className="mt-1.5"><RatingStars rating={review.serviceRating} /></div>
              </div>
            </div>
            {review.review ? <p className="text-sm leading-relaxed text-neutral-800">{review.review}</p> : null}
            {review.photoUrl ? (
              <img src={review.photoUrl} alt="Review attachment" className="size-24 rounded-xl border border-agrivive-line object-cover" />
            ) : null}
            {review.sellerResponse ? (
              <div className="border-l-2 border-agrivive-primary/50 pl-3.5 text-xs">
                <p className="font-semibold text-agrivive-forest">Reply from stall</p>
                <p className="mt-0.5 leading-relaxed text-neutral-700">{review.sellerResponse}</p>
              </div>
            ) : null}
            {canEdit ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button type="button" variant="outline" onClick={() => setEditing(true)} className="min-h-11 rounded-xl px-4 text-xs">
                  Edit review
                </Button>
                <span className="text-xs text-neutral-600">
                  Editable until {formatDate(review.editableUntil, { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <OrderGeneralReviewForm
            orderId={order.id}
            existing={review}
            onSaved={(saved) => { setReview(saved); setEditing(false); }}
            onCancel={() => setEditing(false)}
          />
        )}
      </div>

      <p className="flex items-center gap-2 text-xs text-neutral-600">
        <MessageSquare aria-hidden="true" className="size-4 text-agrivive-primary" />
        <span>Your produce rating automatically applies across all items picked up in this order.</span>
      </p>
    </section>
  );
}
