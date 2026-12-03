"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import type { MarketplaceProduct } from "../types";

export function ProductCardSellerRow({ seller }: { seller: MarketplaceProduct["seller"] }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = seller.shopName
    .split(" ")
    .map((word) => word[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase() || "AG";

  useEffect(() => setImageFailed(false), [seller.image]);

  const statusBadge = seller.closedToday
    ? { label: "Closed today", className: "bg-neutral-100 text-neutral-700 border-neutral-200" }
    : seller.away
      ? { label: "Away", className: "bg-[#FFF3D6] text-amber-900 border-amber-200" }
      : seller.openNow === false
        ? { label: "Closed now", className: "bg-neutral-100 text-neutral-700 border-neutral-200" }
        : { label: "Open", className: "bg-agrivive-mist text-agrivive-forest border-agrivive-sage/50" };

  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <Link
        href={`/sellers/${seller.id}`}
        onClick={(e) => e.stopPropagation()}
        className="group/seller flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary"
      >
        {seller.image && !imageFailed ? (
          <img
            src={seller.image}
            alt={`${seller.shopName} profile`}
            onError={() => setImageFailed(true)}
            className="size-9 shrink-0 rounded-full border border-agrivive-line object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-agrivive-sage/60 bg-agrivive-mist font-heading text-xs font-bold text-agrivive-forest"
          >
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-tight text-agrivive-ink group-hover/seller:text-agrivive-primary">
            {seller.shopName}
          </p>
          <p className="mt-0.5 truncate text-xs text-neutral-600">
            Owner: {seller.name}
          </p>
        </div>
      </Link>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadge.className}`}>
          {statusBadge.label}
        </span>
        {seller.rating ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-agrivive-ink">
            <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span>{seller.rating}</span>
            <span className="font-normal text-neutral-600">({seller.reviewCount ?? 0})</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
