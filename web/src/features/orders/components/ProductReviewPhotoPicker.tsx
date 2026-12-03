"use client";

import { useEffect, useState } from "react";
import { Camera, X } from "lucide-react";

export const REVIEW_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_REVIEW_PHOTO_BYTES = 5 * 1024 * 1024;
export const MAX_REVIEW_PHOTOS = 5;

export function ProductReviewPhotoPicker({
  inputId,
  existingPhotos = [],
  pendingFiles,
  onAddFiles,
  onRemovePending,
  onDeleteExisting,
  onError,
}: {
  inputId: string;
  existingPhotos?: { id: string; url: string }[];
  pendingFiles: File[];
  onAddFiles: (files: File[]) => void;
  onRemovePending: (index: number) => void;
  onDeleteExisting?: (photoId: string) => void;
  onError: (message: string) => void;
}) {
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = pendingFiles.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => { urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [pendingFiles]);

  function handleChange(fileList: FileList | null) {
    if (!fileList) return;
    const room = MAX_REVIEW_PHOTOS - existingPhotos.length - pendingFiles.length;
    if (room <= 0) {
      onError(`You can attach up to ${MAX_REVIEW_PHOTOS} photos.`);
      return;
    }
    const picked = Array.from(fileList).slice(0, room);
    for (const file of picked) {
      if (!REVIEW_PHOTO_TYPES.includes(file.type)) {
        onError("Use JPG, PNG, or WebP photos.");
        return;
      }
      if (file.size > MAX_REVIEW_PHOTO_BYTES) {
        onError("Each photo must be under 5 MB.");
        return;
      }
    }
    onError("");
    onAddFiles(picked);
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-agrivive-line bg-white px-3.5 text-xs font-semibold hover:bg-muted"
      >
        <Camera className="size-4" aria-hidden="true" />
        Photos ({existingPhotos.length + pendingFiles.length}/{MAX_REVIEW_PHOTOS})
      </label>
      <input
        id={inputId}
        type="file"
        multiple
        accept={REVIEW_PHOTO_TYPES.join(",")}
        className="sr-only"
        onChange={(e) => handleChange(e.target.files)}
      />
      {existingPhotos.length > 0 || previews.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {existingPhotos.map((photo) => (
            <div key={photo.id} className="relative">
              <img src={photo.url} alt="" className="size-16 rounded-xl border border-agrivive-line object-cover" />
              {onDeleteExisting ? (
                <button
                  type="button"
                  onClick={() => onDeleteExisting(photo.id)}
                  aria-label="Delete saved photo"
                  className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-neutral-900 text-white cursor-pointer"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ))}
          {previews.map((url, idx) => (
            <div key={`${url}-${idx}`} className="relative">
              <img src={url} alt="" className="size-16 rounded-xl border border-agrivive-line object-cover" />
              <button
                type="button"
                onClick={() => onRemovePending(idx)}
                aria-label="Remove selected photo"
                className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-neutral-900 text-white cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
