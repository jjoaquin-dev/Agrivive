"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, MapPin, Star, TrendingDown } from "lucide-react";
import { formatNumber, formatTime } from "@/src/lib/format";
import { formatPeso as money } from "@/src/lib/money";
import type { MarketplaceProduct } from "../types";

function formatRelativeDrop(dueIso: string): string | null {
  const diffMs = new Date(dueIso).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return "soon";
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `in ${minutes}m`;
  return minutes > 0 ? `in ${hours}h ${minutes}m` : `in ${hours}h`;
}

export function ProductCardDetails({
  product,
  soldOut,
  onSelectSeller,
}: {
  product: MarketplaceProduct;
  soldOut: boolean;
  onSelectSeller?: (sellerId: string) => void;
}) {
  const [dropCountdown, setDropCountdown] = useState<string | null>(null);
  const nextDropAt = product.nextPriceReductionAt ?? null;
  const dropAmount = Number(product.priceReductionAmount ?? 0);
  const showPriceDrop = !soldOut && dropAmount > 0 && product.priceReductionEnabled !== false;

  useEffect(() => {
    setDropCountdown(showPriceDrop && nextDropAt ? formatRelativeDrop(nextDropAt) : null);
  }, [showPriceDrop, nextDropAt]);

  const qty = Number(product.productQty) || 0;
  const originalQty = product.originalQty != null ? Number(product.originalQty) : qty;
  const totalQty = Math.max(originalQty, qty, 0);
  const stockPercent = totalQty > 0 ? Math.min(100, Math.max(0, Math.round((qty / totalQty) * 100))) : 0;
  const lowStock = !soldOut && (qty <= 5 || stockPercent <= 25);
  const basePrice = product.basePrice != null ? Number(product.basePrice) : null;
  const currentPrice = Number(product.productPrice);
  const isReduced = basePrice !== null && basePrice > currentPrice;
  const unitText = qty === 1 || product.scalingType.endsWith("s") ? product.scalingType : `${product.scalingType}s`;

  const noteSummary = [
    product.description?.trim(),
    product.bestFor?.trim() ? `Best for: ${product.bestFor.trim()}` : null,
    product.storageTip?.trim() ? `Store: ${product.storageTip.trim()}` : null,
  ].filter(Boolean).join(" · ");

  return (
    <div className="mt-2.5 flex flex-1 flex-col justify-between space-y-2">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="truncate rounded-full bg-neutral-100 px-2 py-0.5 font-semibold text-agrivive-ink">
            {product.productType}
          </span>
          {product.reviewCount > 0 && product.averageRating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-agrivive-ink">
              <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span>{product.averageRating}</span>
              <span className="font-normal text-neutral-600">({product.reviewCount})</span>
            </span>
          ) : (
            <span className="font-medium text-neutral-600">New listing</span>
          )}
        </div>

        <h3 className="truncate font-heading text-base font-bold leading-snug tracking-tight text-agrivive-ink" title={product.productName}>
          <Link
            href={`/marketplace/${product.id}`}
            className="transition-colors hover:text-agrivive-primary focus-visible:underline focus-visible:outline-none"
          >
            {product.productName}
          </Link>
        </h3>

        <div
          className={`rounded-lg border px-2.5 py-1 text-xs ${
            noteSummary
              ? "border-agrivive-line/70 bg-agrivive-wash/60 text-neutral-700"
              : "border-dashed border-agrivive-line bg-[#FAF9F5] text-neutral-600"
          }`}
        >
          <p className="truncate">{noteSummary || "No extra seller notes yet"}</p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-agrivive-line bg-agrivive-wash px-2.5 py-1 text-xs">
          {onSelectSeller ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectSeller(product.seller.id);
              }}
              className="flex min-h-8 min-w-0 flex-1 items-center gap-1.5 text-left font-medium text-agrivive-ink hover:text-agrivive-primary cursor-pointer"
              title={product.seller.detailAddress}
            >
              <MapPin className="size-3.5 shrink-0 text-agrivive-primary" aria-hidden="true" />
              <span className="truncate">{product.seller.detailAddress}</span>
            </button>
          ) : (
            <div className="flex min-h-8 min-w-0 flex-1 items-center gap-1.5 font-medium text-agrivive-ink">
              <MapPin className="size-3.5 shrink-0 text-agrivive-primary" aria-hidden="true" />
              <span className="truncate">{product.seller.detailAddress}</span>
            </div>
          )}
          {product.seller.distanceKm != null ? (
            <span className="shrink-0 font-semibold text-agrivive-primary tabular-nums">
              {product.seller.distanceKm.toFixed(1)} km away
            </span>
          ) : null}
        </div>

        <div className="space-y-1.5 border-b border-neutral-100 pb-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-heading text-lg font-bold leading-none tracking-tight text-agrivive-primary tabular-nums">
                {money(currentPrice)}
              </span>
              {isReduced ? (
                <del className="text-xs font-normal leading-none text-neutral-600 tabular-nums">
                  {money(basePrice!)}
                </del>
              ) : null}
              <span className="text-xs font-normal leading-none text-neutral-600">
                / {product.scalingType}
              </span>
            </div>
            <span className="text-xs font-medium text-neutral-700 tabular-nums">
              {formatNumber(qty)}{totalQty > qty ? ` / ${formatNumber(totalQty)}` : ""} {unitText} left
            </span>
          </div>

          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/80"
            role="progressbar"
            aria-label="Stock remaining"
            aria-valuenow={stockPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full rounded-full transition-all ${
                soldOut ? "bg-neutral-300" : lowStock ? "bg-amber-600" : "bg-agrivive-primary"
              }`}
              style={{ width: `${stockPercent}%` }}
            />
          </div>

          {showPriceDrop ? (
            <div className="flex items-center gap-1.5 rounded-lg bg-[#FFF3D6] px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              {nextDropAt ? <Clock className="size-3 shrink-0" aria-hidden="true" /> : <TrendingDown className="size-3 shrink-0" aria-hidden="true" />}
              <span className="truncate">
                {nextDropAt
                  ? `Drops ${money(dropAmount)} at ${formatTime(nextDropAt)}${dropCountdown ? ` (${dropCountdown})` : ""}`
                  : `Drops ${money(dropAmount)} every 6 hrs after Boost`}
              </span>
            </div>
          ) : (
            <p className="truncate px-0.5 text-[11px] font-medium text-neutral-600">
              Fixed stall price
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
