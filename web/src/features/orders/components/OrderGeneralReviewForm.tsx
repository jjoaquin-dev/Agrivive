"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Camera } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RatingPicker } from "@/src/components/RatingStars";
import type { BuyerOrderReview } from "@/src/features/marketplace/types";
import { ApiError } from "@/src/lib/api";
import { createBuyerOrderReview, editBuyerOrderReview, uploadBuyerReviewPhoto } from "../api/orders";
import { MAX_REVIEW_PHOTO_BYTES, REVIEW_PHOTO_TYPES } from "./ProductReviewPhotoPicker";

export function OrderGeneralReviewForm({
  orderId,
  existing,
  onSaved,
  onCancel,
}: {
  orderId: string;
  existing: BuyerOrderReview | null;
  onSaved: (saved: BuyerOrderReview) => void;
  onCancel?: () => void;
}) {
  const [productRating, setProductRating] = useState(existing?.productRating ?? 0);
  const [serviceRating, setServiceRating] = useState(existing?.serviceRating ?? 0);
  const [comment, setComment] = useState(existing?.review ?? "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!photoFile) { setPhotoPreview(null); return; }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  function handlePickPhoto(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    if (!REVIEW_PHOTO_TYPES.includes(file.type)) { setSubmitError("Use a JPG, PNG, or WebP photo."); return; }
    if (file.size > MAX_REVIEW_PHOTO_BYTES) { setSubmitError("Photo must be under 5 MB."); return; }
    setSubmitError("");
    setPhotoFile(file);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (productRating < 1 || serviceRating < 1) {
      setSubmitError("Pick stars for both overall produce quality and seller service.");
      return;
    }
    setSaving(true);
    setSubmitError("");
    try {
      const body = { productRating, serviceRating, review: comment.trim() };
      let saved = existing ? await editBuyerOrderReview(orderId, body) : await createBuyerOrderReview(orderId, body);
      if (photoFile) {
        saved = await uploadBuyerReviewPhoto(orderId, photoFile);
        setPhotoFile(null);
      }
      onSaved(saved);
    } catch (reason) {
      setSubmitError(reason instanceof ApiError ? reason.message : "Could not save your review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <RatingPicker value={productRating} onChange={(val) => { setProductRating(val); setSubmitError(""); }} label="Produce quality overall" />
        <RatingPicker value={serviceRating} onChange={(val) => { setServiceRating(val); setSubmitError(""); }} label="Seller pickup service" />
      </div>

      <div>
        <label htmlFor={`order-review-${orderId}`} className="block text-xs font-semibold text-agrivive-ink">
          Comment <span className="font-normal text-neutral-600">(optional)</span>
        </label>
        <textarea
          id={`order-review-${orderId}`}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="Share freshness, pickup speed, or anything helpful for other buyers"
          className="mt-1.5 w-full rounded-xl border border-agrivive-line bg-white px-3.5 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary/25"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={`order-review-photo-${orderId}`} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-agrivive-line bg-white px-3.5 text-xs font-semibold hover:bg-neutral-50">
          <Camera className="size-4" aria-hidden="true" />
          <span>{photoFile ? "Change photo" : existing?.photoUrl ? "Replace photo" : "Add photo"}</span>
        </label>
        <input id={`order-review-photo-${orderId}`} type="file" accept={REVIEW_PHOTO_TYPES.join(",")} className="sr-only" onChange={(e) => handlePickPhoto(e.target.files)} />
        {photoPreview ? <img src={photoPreview} alt="Selected preview" className="size-14 rounded-xl border border-agrivive-line object-cover" /> : null}
      </div>

      {submitError ? <Alert variant="destructive" className="rounded-xl text-xs"><AlertDescription>{submitError}</AlertDescription></Alert> : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-sm font-semibold text-white hover:bg-agrivive-primary/90">
          {saving ? "Saving..." : existing ? "Save changes" : "Post review"}
        </Button>
        {existing && onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} className="min-h-11 rounded-xl px-4 text-sm">Cancel</Button>
        ) : null}
      </div>
    </form>
  );
}
