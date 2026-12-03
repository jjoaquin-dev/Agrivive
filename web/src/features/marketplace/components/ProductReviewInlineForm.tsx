"use client";

import { useState, type FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RatingPicker } from "@/src/components/RatingStars";
import { ApiError } from "@/src/lib/api";
import { addBuyerProductReviewPhoto, createBuyerProductReview } from "@/src/features/orders/api/orders";
import { ProductReviewPhotoPicker } from "@/src/features/orders/components/ProductReviewPhotoPicker";
import type { ProductReviewEligibility } from "../types";

export function ProductReviewInlineForm({
  productId,
  eligibility,
  onSubmitted,
  onCancel,
}: {
  productId: string;
  eligibility: ProductReviewEligibility;
  onSubmitted: () => Promise<void>;
  onCancel: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving || !eligibility.canReview) return;
    if (rating < 1) { setFormError("Pick a star rating for this produce."); return; }
    setSaving(true);
    setFormError("");
    try {
      const created = await createBuyerProductReview(productId, {
        orderId: eligibility.eligibleOrderId ?? undefined,
        orderItemId: eligibility.eligibleOrderItemId ?? undefined,
        rating,
        review: comment.trim() || undefined,
      });
      for (const file of photos) {
        await addBuyerProductReviewPhoto(created.id, file);
      }
      await onSubmitted();
    } catch (reason) {
      setFormError(reason instanceof ApiError ? reason.message : "We could not save your review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 rounded-2xl border border-agrivive-line bg-white p-5 shadow-sm" noValidate>
      <RatingPicker value={rating} onChange={(val) => { setRating(val); setFormError(""); }} label="How was this produce?" />
      <div>
        <label htmlFor={`prod-review-${productId}`} className="block text-xs font-semibold text-foreground">
          Review <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id={`prod-review-${productId}`}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="Share details about freshness, size, or quality"
          className="mt-1 w-full rounded-xl border border-agrivive-line bg-white px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary/20"
        />
      </div>
      <ProductReviewPhotoPicker
        inputId={`prod-review-photos-${productId}`}
        pendingFiles={photos}
        onAddFiles={(files) => setPhotos((prev) => [...prev, ...files])}
        onRemovePending={(idx) => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
        onError={setFormError}
      />
      {formError ? <Alert variant="destructive" className="text-xs"><AlertDescription>{formError}</AlertDescription></Alert> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-sm font-semibold text-white">
          {saving ? "Posting…" : "Post review"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} className="min-h-11 rounded-xl px-5 text-sm">
          Cancel
        </Button>
      </div>
    </form>
  );
}
