"use client";

import Link from "next/link";
import { CalendarClock, Clock, Loader2, MapPin } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ProductImage } from "@/src/features/marketplace/components/ProductImage";
import type { ReservationTerms } from "@/src/features/reservation/api/reservation";
import type { ReserveSeller } from "@/src/features/reservation/components/ReservePickupModal";
import { formatPickupBy, formatStallHours } from "@/src/features/reservation/lib/formatTerms";
import { formatPeso } from "@/src/lib/money";

type Terms = ReservationTerms | { error: string } | undefined;

export function CheckoutStallCard({
  seller,
  terms,
  excluded,
  canToggleExclude,
  onToggleExclude,
}: {
  seller: ReserveSeller;
  terms: Terms;
  excluded: boolean;
  canToggleExclude: boolean;
  onToggleExclude: () => void;
}) {
  if (excluded) {
    return (
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-agrivive-line bg-white/60 p-5">
        <div>
          <h2 className="font-heading text-base font-bold text-agrivive-ink">{seller.shopName}</h2>
          <p className="text-xs text-neutral-600">Skipped for this checkout. Items stay in your cart.</p>
        </div>
        <button
          type="button"
          onClick={onToggleExclude}
          className="min-h-11 rounded-xl border border-agrivive-line bg-white px-4 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-mist cursor-pointer"
        >
          Include stall
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-agrivive-line bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-100 pb-3.5">
        <div className="min-w-0 flex-1">
          <Link href={`/sellers/${seller.sellerId}`} className="font-heading text-lg font-bold text-agrivive-ink hover:text-agrivive-primary">
            {seller.shopName}
          </Link>
          {seller.address ? (
            <p className="mt-1 flex items-start gap-1.5 text-xs text-neutral-600">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-agrivive-primary" aria-hidden="true" />
              <span>{seller.address}</span>
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-heading text-base font-bold text-agrivive-primary tabular-nums">
            {formatPeso(seller.amount ?? 0)}
          </span>
          {canToggleExclude ? (
            <button
              type="button"
              onClick={onToggleExclude}
              className="min-h-10 rounded-lg border border-agrivive-line px-2.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 cursor-pointer"
            >
              Skip stall
            </button>
          ) : null}
        </div>
      </div>

      <ul className="space-y-2.5">
        {seller.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 rounded-xl border border-agrivive-line bg-agrivive-wash/60 p-2.5">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-agrivive-line bg-white">
              <ProductImage src={item.imageUrl ?? null} alt={item.name} category={item.productType} className="size-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-agrivive-ink">{item.name}</p>
              <p className="mt-0.5 text-xs text-neutral-600">
                {item.quantity} {item.unit} x {formatPeso(item.price)}
              </p>
            </div>
            <p className="shrink-0 font-heading text-sm font-bold text-agrivive-ink tabular-nums">
              {formatPeso(item.price * Number(item.quantity))}
            </p>
          </li>
        ))}
      </ul>

      {!terms ? (
        <p className="flex items-center gap-2 text-xs text-neutral-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span>Checking stall pickup hours...</span>
        </p>
      ) : "error" in terms ? (
        <Alert variant="destructive" className="rounded-xl">
          <AlertDescription>{terms.error}</AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-2.5 border-t border-neutral-100 pt-3">
          <p className="flex items-center gap-2 text-xs text-neutral-600">
            <Clock className="size-4 shrink-0 text-neutral-500" aria-hidden="true" />
            <span>{formatStallHours(terms)}</span>
          </p>
          <div className="rounded-xl border border-agrivive-primary/25 bg-[#F0F7EB] px-4 py-3 text-agrivive-forest">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
              <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
              <span>Pick up on or before</span>
            </p>
            <p className="mt-1 pl-6 text-base font-bold">{formatPickupBy(terms.pickupBy)}</p>
            <p className="mt-0.5 pl-6 text-xs leading-snug">
              {terms.is24Hours
                ? "After that time your pickup QR stops working."
                : `Closes ${terms.closingBufferMinutes} minutes after pickup cutoff.${terms.qrUntil && !Number.isNaN(Date.parse(terms.qrUntil)) ? ` QR stays valid until ${formatPickupBy(terms.qrUntil)}.` : ""}`}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
