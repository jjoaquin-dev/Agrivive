"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { ListingMediaItem, MarketplaceProductType } from "../types";
import { GalleryVideoPlayer } from "./GalleryVideoPlayer";
import { ProductImage } from "./ProductImage";

type GalleryItem = {
  id: string;
  mediaType: "image" | "video";
  contentType?: string;
  url: string;
};

export function ProductMediaGallery({
  media,
  fallbackImageUrl,
  productName,
  category,
}: {
  media?: ListingMediaItem[];
  fallbackImageUrl: string | null;
  productName: string;
  category: MarketplaceProductType;
}) {
  const items = useMemo<GalleryItem[]>(() => {
    const validMedia = (media ?? [])
      .filter((item): item is ListingMediaItem & { displayUrl: string } => Boolean(item.displayUrl))
      .map((item) => ({ id: item.id, mediaType: item.mediaType, contentType: item.contentType, url: item.displayUrl }));

    if (validMedia.length > 0) {
      if (fallbackImageUrl && !validMedia.some((m) => m.url === fallbackImageUrl)) {
        return [{ id: "primary-legacy", mediaType: "image" as const, url: fallbackImageUrl }, ...validMedia].slice(0, 9);
      }
      return validMedia;
    }
    return fallbackImageUrl ? [{ id: "primary-legacy", mediaType: "image" as const, url: fallbackImageUrl }] : [];
  }, [fallbackImageUrl, media]);

  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < items.length ? activeIndex : 0;
  const activeItem = items[safeIndex] ?? null;

  if (!activeItem) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#FAFAF8]">
        <ProductImage
          src={fallbackImageUrl}
          alt={productName}
          category={category}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="space-y-3"
      onKeyDown={(event) => {
        if (items.length <= 1) return;
        if (event.key === "ArrowLeft") setActiveIndex((i) => (i - 1 + items.length) % items.length);
        if (event.key === "ArrowRight") setActiveIndex((i) => (i + 1) % items.length);
      }}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#FAFAF8]">
        {activeItem.mediaType === "video" ? (
          <GalleryVideoPlayer
            url={activeItem.url}
            contentType={activeItem.contentType}
            label={`${productName} video ${safeIndex + 1}`}
            className="absolute inset-0 size-full bg-black object-contain"
          />
        ) : (
          <img
            src={activeItem.url}
            alt={`${productName} photo ${safeIndex + 1} of ${items.length}`}
            className="absolute inset-0 size-full object-cover"
          />
        )}

        {items.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => setActiveIndex((i) => (i - 1 + items.length) % items.length)}
              aria-label="Previous media"
              className="absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/95 text-agrivive-ink shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((i) => (i + 1) % items.length)}
              aria-label="Next media"
              className="absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/95 text-agrivive-ink shadow-sm hover:bg-white cursor-pointer"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-neutral-900/80 px-3 py-1 text-xs font-semibold text-white">
              {safeIndex + 1} / {items.length}
            </span>
          </>
        ) : null}
      </div>

      {items.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1" role="list" aria-label="Listing media thumbnails">
          {items.map((item, idx) => {
            const selected = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View ${item.mediaType} ${idx + 1}`}
                aria-current={selected ? "true" : undefined}
                className={`relative size-16 shrink-0 overflow-hidden rounded-xl border-2 transition-colors cursor-pointer ${
                  selected ? "border-agrivive-primary" : "border-agrivive-line hover:border-agrivive-sage"
                }`}
              >
                {item.mediaType === "video" ? (
                  <div className="flex size-full items-center justify-center bg-neutral-900 text-white">
                    <Play className="size-5 fill-white" aria-hidden="true" />
                  </div>
                ) : (
                  <img src={item.url} alt="" className="size-full object-cover" />
                )}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
