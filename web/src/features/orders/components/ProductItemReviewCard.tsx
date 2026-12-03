"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { RatingPicker, RatingStars } from "@/src/components/RatingStars";
import { ApiError } from "@/src/lib/api";
import { formatDate } from "@/src/lib/format";
import type { BuyerOrderItem, ProductItemReview } from "@/src/features/marketplace/types";
import {
  addBuyerProductReviewPhoto,
  createBuyerProductReview,
  deleteBuyerProductReviewPhoto,
  editBuyerProductReview,
} from "../api/orders";
import { ProductReviewPhotoPicker } from "./ProductReviewPhotoPicker";

export function ProductItemReviewCard({
  orderId,
  item,
  existing,
  onChanged,
}: {
  orderId: string;
  item: BuyerOrderItem;
  existing: ProductItemReview | null;
  onChanged: (saved: ProductItemReview) => void;
}) {
  const [editing, setEditing] = useState(!existing);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.review ?? "");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setEditing(!existing);
    setRating(existing?.rating ?? 0);
    setComment(existing?.review ?? "");
  }, [existing]);

  const canEdit = existing ? new Date(existing.editableUntil).getTime() > Date.now() : true;
  const existingPhotos = existing?.photos ?? [];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (rating < 1) { setError("Pick a star rating for this produce."); return; }
    setSaving(true);
    setError("");
    try {
      let saved = existing
        ? await editBuyerProductReview(existing.id, { rating, review: comment.trim() })
        : await createBuyerProductReview(item.productId, {
            orderId,
            orderItemId: item.id,
            rating,
            review: comment.trim() || undefined,
          });
      for (const file of pendingFiles) {
        saved = await addBuyerProductReviewPhoto(saved.id, file);
      }
      setPendingFiles([]);
      setEditing(false);
      onChanged(saved);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Could not save produce review.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePhoto(photoId: string) {
    if (!existing || saving) return;
    setSaving(true);
    setError("");
    try {
      onChanged(await deleteBuyerProductReviewPhoto(existing.id, photoId));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Could not remove photo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-agrivive-line bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-agrivive-line">
        <div>
          <p className="font-heading text-sm font-bold text-agrivive-ink">{item.productName}</p>
          <p className="text-xs text-muted-foreground">{item.quantity} {item.scalingType}</p>
        </div>
        {existing && !editing && canEdit ? (
          <Button type="button" variant="outline" onClick={() => setEditing(true)} className="min-h-11 rounded-xl px-3.5 text-xs">
            Edit review
          </Button>
        ) : null}
      </div>

      {existing && !editing ? (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
            <RatingStars rating={existing.rating} />
          </div>
          {existing.review ? <p className="text-sm text-foreground/90">{existing.review}</p> : null}
          {existingPhotos.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {existingPhotos.map((photo) => (
                <img key={photo.id} src={photo.url} alt={`${item.productName} review photo`} className="size-20 rounded-xl border border-agrivive-line object-cover" />
              ))}
            </div>
          ) : null}
          {existing.sellerResponse ? (
            <div className="rounded-xl border border-agrivive-line bg-[#FAFAFA] p-3 text-xs">
              <p className="font-semibold text-agrivive-primary">Seller response</p>
              <p className="mt-1 text-muted-foreground">{existing.sellerResponse}</p>
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {canEdit
              ? `Editable until ${formatDate(existing.editableUntil, { month: "short", day: "numeric", year: "numeric" })}.`
              : "Review edit window closed."}
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-3 space-y-3" noValidate>
          <RatingPicker value={rating} onChange={(v) => { setRating(v); setError(""); }} label={`Rate ${item.productName}`} />
          <div>
            <label htmlFor={`item-review-${item.id}`} className="block text-xs font-semibold text-foreground">
              Comment <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id={`item-review-${item.id}`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Share notes on freshness or quality"
              className="mt-1 w-full rounded-xl border border-agrivive-line bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary/20"
            />
          </div>
          <ProductReviewPhotoPicker
            inputId={`item-photos-${item.id}`}
            existingPhotos={existingPhotos}
            pendingFiles={pendingFiles}
            onAddFiles={(files) => setPendingFiles((prev) => [...prev, ...files])}
            onRemovePending={(idx) => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
            onDeleteExisting={(photoId) => void handleDeletePhoto(photoId)}
            onError={setError}
          />
          {error ? <Alert variant="destructive" className="text-xs"><AlertDescription>{error}</AlertDescription></Alert> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white">
              {saving ? "Saving…" : existing ? "Save produce review" : "Post produce review"}
            </Button>
            {existing ? (
              <Button type="button" variant="outline" onClick={() => setEditing(false)} className="min-h-11 rounded-xl px-4 text-xs">
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}
