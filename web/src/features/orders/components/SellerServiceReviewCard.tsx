"use client";

import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RatingPicker, RatingStars } from "@/src/components/RatingStars";
import { ApiError } from "@/src/lib/api";
import { formatDate } from "@/src/lib/format";
import type { BuyerOrderReview } from "@/src/features/marketplace/types";
import { createBuyerSellerReview, editBuyerSellerReview } from "../api/orders";

const dateFormat = { month: "short", day: "numeric", year: "numeric" } as const;

export function SellerServiceReviewCard({
  orderId,
  sellerReview,
  onSaved,
}: {
  orderId: string;
  sellerReview: BuyerOrderReview | null;
  onSaved: (review: BuyerOrderReview) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [serviceRating, setServiceRating] = useState(sellerReview?.serviceRating ?? 0);
  const [comment, setComment] = useState(sellerReview?.review ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const canEdit = sellerReview ? new Date(sellerReview.editableUntil).getTime() > Date.now() : true;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (serviceRating < 1) { setError("Pick a star rating for the seller."); return; }
    setSaving(true);
    setError("");
    try {
      const saved = sellerReview
        ? await editBuyerSellerReview(orderId, { serviceRating, review: comment.trim() })
        : await createBuyerSellerReview(orderId, { serviceRating, review: comment.trim() });
      setEditing(false);
      onSaved(saved);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Could not save seller review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="rounded-2xl border border-agrivive-line bg-white p-5 shadow-sm">
      <CardHeader className="p-0 pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">Seller service review</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {sellerReview && !editing ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Star aria-hidden="true" className="size-4 fill-amber-400 text-amber-400" />
              <RatingStars rating={sellerReview.serviceRating} />
            </div>
            <p className="text-sm leading-6 text-muted-foreground">{sellerReview.review ?? "No comment added."}</p>
            {sellerReview.sellerResponse ? (
              <div className="rounded-xl border border-agrivive-line bg-[#FAFAFA] p-3 text-sm">
                <p className="font-semibold text-agrivive-primary">Seller response</p>
                <p className="mt-1 text-muted-foreground">{sellerReview.sellerResponse}</p>
              </div>
            ) : null}
            {canEdit ? (
              <div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setServiceRating(sellerReview.serviceRating);
                    setComment(sellerReview.review ?? "");
                    setEditing(true);
                  }}
                  className="min-h-11 rounded-xl px-4 text-xs"
                >
                  Edit seller review
                </Button>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Editable until {formatDate(sellerReview.editableUntil, dateFormat)}.
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
            <RatingPicker
              value={serviceRating}
              onChange={(val) => { setServiceRating(val); setError(""); }}
              label="How was the seller?"
            />
            <p className="text-xs text-muted-foreground">
              Think about pickup readiness, communication, and order accuracy.
            </p>
            <div>
              <label htmlFor={`seller-review-${orderId}`} className="block text-xs font-semibold text-foreground">
                Comment <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id={`seller-review-${orderId}`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={2000}
                rows={2}
                placeholder="Share how your pickup went"
                className="mt-1 w-full rounded-xl border border-agrivive-line bg-white px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary/20"
              />
            </div>
            {error ? <Alert variant="destructive" className="text-xs"><AlertDescription>{error}</AlertDescription></Alert> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-sm font-semibold text-white">
                {saving ? "Saving…" : sellerReview ? "Save changes" : "Post seller review"}
              </Button>
              {sellerReview ? (
                <Button type="button" variant="outline" onClick={() => setEditing(false)} className="min-h-11 rounded-xl px-4 text-sm">
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
