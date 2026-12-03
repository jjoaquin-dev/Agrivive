import { Clock, MapPin, ShieldCheck, UserCheck } from "lucide-react";
import { getDirectionsUrl } from "@/src/lib/maps";
import { formatOpeningHours } from "../lib/openingHours";
import type { MarketplaceSellerProfile } from "../types";
import { MessageSellerButton } from "./MessageSellerButton";
import { SellerFollowButton } from "./SellerFollowButton";
import { SellerProfileAvatar } from "./SellerProfileAvatar";
import { SellerRatingPill } from "./SellerRatingPill";

export function SellerStorefrontHeader({
  seller,
  productCount = 0,
}: {
  seller: MarketplaceSellerProfile;
  productCount?: number;
}) {
  const directionsUrl = getDirectionsUrl(seller.latitude, seller.longitude, seller.detailAddress);
  const hoursRows = formatOpeningHours(seller.openingHours ?? []);

  return (
    <header className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      {/* Lead Bento Tile: Stall Identity & Quick Actions */}
      <div className="flex flex-col justify-between rounded-2xl border border-agrivive-line bg-white p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <SellerProfileAvatar imageUrl={seller.image} shopName={seller.shopName} />

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-agrivive-sage/50 bg-agrivive-mist px-2.5 py-0.5 text-xs font-semibold text-agrivive-forest">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Verified stall
              </span>
              <SellerRatingPill sellerId={seller.id} />
              {productCount > 0 ? (
                <span className="rounded-full border border-agrivive-line bg-agrivive-wash px-2.5 py-0.5 text-xs font-semibold text-agrivive-ink">
                  {productCount} live {productCount === 1 ? "listing" : "listings"}
                </span>
              ) : null}
            </div>

            <h1 className="font-heading text-2xl font-bold leading-tight text-agrivive-ink sm:text-3xl">
              {seller.shopName}
            </h1>

            {seller.ownerName ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                <UserCheck className="size-3.5 text-agrivive-primary" aria-hidden="true" />
                <span>Stall owner: <strong className="font-semibold text-agrivive-ink">{seller.ownerName}</strong></span>
              </p>
            ) : null}

            <p className="max-w-xl text-sm leading-relaxed text-neutral-600">
              Fresh surplus produce prepared for local pickup. Reserve online and pay cash directly at the stall.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-neutral-100 pt-4">
          <SellerFollowButton sellerId={seller.id} />
          <MessageSellerButton context="seller" id={seller.id} />
        </div>
      </div>

      {/* Side Bento Column: Pickup Location & Hours */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-agrivive-line bg-white p-5 shadow-xs">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-agrivive-mist text-agrivive-primary">
              <MapPin className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1">
              <h2 className="font-heading text-sm font-bold text-agrivive-ink">Pickup location</h2>
              <p className="text-xs leading-relaxed text-neutral-700">
                {seller.detailAddress || "Davao City Public Market"}
              </p>
              <p className="text-xs leading-relaxed text-neutral-600">
                {seller.pickupInstructions || "Ask the vendor about the best pickup counter after reserving."}
              </p>
            </div>
          </div>
          {directionsUrl ? (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center rounded-xl border border-agrivive-line bg-agrivive-wash px-3 text-xs font-semibold text-agrivive-primary transition hover:bg-agrivive-mist"
            >
              Directions
            </a>
          ) : null}
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-agrivive-line bg-white p-5 shadow-xs">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF4E5] text-amber-800">
            <Clock className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <h2 className="font-heading text-sm font-bold text-agrivive-ink">Opening hours</h2>
            {hoursRows.length > 0 ? (
              <dl className="space-y-1 text-xs">
                {hoursRows.map((row) => (
                  <div key={row.days} className="flex items-center justify-between gap-3 text-neutral-700">
                    <dt className="font-medium">{row.days}</dt>
                    <dd className={row.time === "Closed" ? "text-neutral-500" : "font-semibold text-agrivive-ink"}>{row.time}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-xs leading-relaxed text-neutral-600">
                Open daily for scheduled marketplace pickup reservations.
              </p>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
