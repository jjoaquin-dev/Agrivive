"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, MapPin, Package, Star, Store } from "lucide-react";
import { getDirectionsUrl } from "@/src/lib/maps";
import type { MarketplaceSellerMapResult } from "../types";

export function SellerDirectoryCard({
  seller,
  featured = false,
}: {
  seller: MarketplaceSellerMapResult;
  featured?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = seller.shopName
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase() || "AG";

  useEffect(() => setImageFailed(false), [seller.image]);
  const directionsUrl = getDirectionsUrl(seller.latitude, seller.longitude, seller.detailAddress);

  return (
    <article
      className={`group flex h-full flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        featured ? "border-agrivive-primary/35 md:col-span-2" : "border-agrivive-line"
      }`}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/sellers/${seller.id}`}
            className="flex min-w-0 flex-1 items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary rounded-xl"
          >
            {seller.image && !imageFailed ? (
              <img
                src={seller.image}
                alt={`${seller.shopName} profile`}
                onError={() => setImageFailed(true)}
                className="size-14 shrink-0 rounded-2xl border border-agrivive-line object-cover shadow-xs"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl border border-agrivive-sage/60 bg-agrivive-mist font-heading text-xs font-bold text-agrivive-forest"
              >
                <Store className="size-4 text-agrivive-primary" />
                <span>{initials}</span>
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-heading text-lg font-bold text-agrivive-ink group-hover:text-agrivive-primary">
                {seller.shopName}
              </h2>
              <p className="mt-0.5 truncate text-xs font-medium text-neutral-600">
                Owner: {seller.name}
              </p>
            </div>
          </Link>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-agrivive-mist px-2.5 py-1 text-xs font-semibold text-agrivive-forest">
            <Package className="size-3.5" aria-hidden="true" />
            {seller.productCount} {seller.productCount === 1 ? "listing" : "listings"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {seller.rating != null ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-[#FFF8E6] px-2.5 py-1 font-semibold text-amber-900">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>{seller.rating.toFixed(1)}</span>
              <span className="font-normal">({seller.reviewCount ?? 0} reviews)</span>
            </span>
          ) : (
            <span className="rounded-full border border-agrivive-line bg-agrivive-wash px-2.5 py-1 font-medium text-neutral-700">
              New local stall
            </span>
          )}
          {seller.distanceKm != null ? (
            <span className="rounded-full border border-agrivive-sage/40 bg-white px-2.5 py-1 font-semibold text-agrivive-primary tabular-nums">
              {seller.distanceKm.toFixed(1)} km away
            </span>
          ) : null}
        </div>

        <div className="space-y-1.5 rounded-xl border border-agrivive-line bg-agrivive-wash p-3 text-xs">
          <p className="flex items-start gap-2 font-medium text-agrivive-ink">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-agrivive-primary" aria-hidden="true" />
            <span className="line-clamp-2">{seller.detailAddress}</span>
          </p>
          {seller.pickupInstructions ? (
            <p className="line-clamp-2 pl-5.5 text-neutral-600 leading-relaxed">
              {seller.pickupInstructions}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 border-t border-neutral-100 pt-3.5">
        <Link
          href={`/sellers/${seller.id}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white transition hover:bg-agrivive-primary/90"
        >
          <span>Visit stall</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
        {directionsUrl ? (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-agrivive-line bg-white px-3.5 text-xs font-semibold text-agrivive-ink transition hover:bg-agrivive-wash"
          >
            <Compass className="size-3.5 text-agrivive-primary" aria-hidden="true" />
            <span>Map</span>
          </a>
        ) : null}
      </div>
    </article>
  );
}
