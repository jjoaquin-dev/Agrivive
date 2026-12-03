"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Film, ImageIcon, Play } from "lucide-react";
import type { ListingMediaItem } from "../types";
import { GalleryVideoPlayer } from "./GalleryVideoPlayer";

export function SellerStallMediaGallery({
  media,
  shopName,
}: {
  media?: ListingMediaItem[];
  shopName: string;
}) {
  const valid = (media ?? []).filter(
    (item): item is ListingMediaItem & { displayUrl: string } => Boolean(item.displayUrl),
  );
  const [activeIndex, setActiveIndex] = useState(0);

  if (valid.length === 0) {
    return (
      <section aria-label="Stall photos and videos" className="mt-6 rounded-2xl border border-agrivive-line bg-white p-4 sm:p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold text-agrivive-ink">Stall photos and videos</h2>
          <span className="text-xs font-semibold text-neutral-600">0 files</span>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-agrivive-line bg-[#FAF9F5] px-4 py-8 text-center">
          <div className="mb-2.5 flex items-center gap-2 rounded-full border border-agrivive-line bg-white px-3 py-1.5 text-neutral-600">
            <ImageIcon className="size-4" aria-hidden="true" />
            <Film className="size-4" aria-hidden="true" />
          </div>
          <p className="font-heading text-sm font-semibold text-agrivive-ink">
            No stall photos or videos yet
          </p>
          <p className="mt-1 max-w-md text-xs text-neutral-600">
            {shopName} has not uploaded stall photos or videos yet.
          </p>
        </div>
      </section>
    );
  }
  const safeIndex = activeIndex < valid.length ? activeIndex : 0;
  const current = valid[safeIndex]!;

  return (
    <section aria-label="Stall photos and videos" className="mt-6 rounded-2xl border border-agrivive-line bg-white p-4 sm:p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-agrivive-ink">Stall photos and videos</h2>
        <span className="text-xs font-semibold text-agrivive-stone">
          {safeIndex + 1} of {valid.length}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#FAFAF8]">
          {current.mediaType === "video" ? (
            <GalleryVideoPlayer
              url={current.displayUrl}
              contentType={current.contentType}
              label={`${shopName} stall video ${safeIndex + 1}`}
              className="size-full bg-black object-contain"
            />
          ) : (
            <img
              src={current.displayUrl}
              alt={`${shopName} stall photo ${safeIndex + 1}`}
              className="size-full object-cover"
            />
          )}

          {valid.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i - 1 + valid.length) % valid.length)}
                aria-label="Previous stall media"
                className="absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/95 text-agrivive-ink shadow-sm hover:bg-white cursor-pointer"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i + 1) % valid.length)}
                aria-label="Next stall media"
                className="absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/95 text-agrivive-ink shadow-sm hover:bg-white cursor-pointer"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3 content-start">
          {valid.map((item, idx) => {
            const selected = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Select stall ${item.mediaType} ${idx + 1}`}
                aria-current={selected ? "true" : undefined}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-colors cursor-pointer ${
                  selected ? "border-agrivive-primary" : "border-agrivive-line hover:border-agrivive-sage"
                }`}
              >
                {item.mediaType === "video" ? (
                  <div className="flex size-full items-center justify-center bg-neutral-900 text-white">
                    <Play className="size-5 fill-white" aria-hidden="true" />
                  </div>
                ) : (
                  <img src={item.displayUrl} alt="" className="size-full object-cover" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
