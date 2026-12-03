"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronRight, Maximize2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { MarketplaceSellerMapResult } from "../types";

const InteractiveSellerMap = dynamic(
  () => import("./InteractiveSellerMap").then((m) => m.InteractiveSellerMap),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full rounded-2xl sm:h-80" /> }
);

const SellerMapModal = dynamic(
  () => import("./SellerMapModal").then((m) => m.SellerMapModal),
  { ssr: false }
);

type MarketplaceSellerSectionProps = {
  sellers: MarketplaceSellerMapResult[];
  unmappedSellerCount: number;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
  selectedSellerId: string | null;
  loading: boolean;
  error: string;
  onSelectSeller: (sellerId: string) => void;
  onRetry: () => void;
  onCloseMap?: () => void;
};

export function MarketplaceSellerSection(props: MarketplaceSellerSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const sellerList = props.sellers.map((s) => {
    const marketLocation = s.detailAddress
      ? s.detailAddress.split(",")[0].replace(/^Stall\s*#__,\s*/i, "").trim()
      : "Davao City";
    const locationText = s.distanceKm !== null ? `${s.distanceKm.toFixed(1)} km away` : marketLocation;
    const ratingDisplay = typeof s.rating === "number" && s.rating > 0 ? s.rating.toFixed(1) : "0";

    return {
      id: s.id,
      name: s.shopName,
      ownerName: s.name,
      count: s.productCount,
      distance: locationText,
      rating: ratingDisplay,
      avatar: s.image,
      initials: (s.shopName || s.name || "ST").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(),
    };
  });

  return (
    <section className="relative overflow-hidden rounded-2xl border border-neutral-200/80 bg-[linear-gradient(135deg,rgba(254,169,56,0.04)_0%,rgba(252,236,154,0.08)_20%,rgba(255,255,255,0.96)_50%,rgba(198,199,54,0.05)_75%,rgba(69,125,0,0.035)_100%)] p-5 sm:p-6 lg:p-[28px] shadow-sm">
      {/* Background Palette Ambient Glow Orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -left-16 size-64 rounded-full bg-agrivive-terracotta/4 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 size-64 rounded-full bg-agrivive-cream/8 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-12 right-1/4 size-60 rounded-full bg-[#C6C736]/4 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-16 size-72 rounded-full bg-agrivive-primary/3 blur-3xl" />

      <div className="relative z-10 grid gap-6 lg:grid-cols-[340px_1fr] lg:items-start">
        {/* Left Column: Stall Hub Selector */}
        <div className="flex flex-col px-1 lg:max-h-[640px]">
          <div>
            <p className="type-eyebrow text-agrivive-primary">
              Near you
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-agrivive-ink">
              Find a seller nearby
            </h2>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-agrivive-stone">
            Select a pin or a seller card to compare pickup spots and available produce.
          </p>

          <div className="mt-4 space-y-2.5 lg:flex-1 lg:overflow-y-auto lg:pr-1">
            {props.loading && sellerList.length === 0 ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 w-full animate-pulse rounded-2xl bg-white/70" />
                ))}
              </div>
            ) : sellerList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-white/60 p-5 text-center">
                <p className="font-heading text-sm font-semibold text-agrivive-ink">
                  No local stalls found
                </p>
                <p className="mt-1 text-xs text-agrivive-stone">
                  Check your location filter or browse the harvest listings below.
                </p>
              </div>
            ) : (
              sellerList.map((seller) => {
                const isSelected = props.selectedSellerId === seller.id;

                return (
                  <button
                    key={seller.id}
                    type="button"
                    onClick={() => props.onSelectSeller(seller.id)}
                    className={`group relative flex h-[80px] w-full items-center justify-between rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                      isSelected
                        ? "border-agrivive-primary border-l-4 border-l-agrivive-primary bg-gradient-to-r from-[#F0F7ED] via-white to-white shadow-sm"
                        : "border-neutral-200/80 bg-white hover:border-[#96B125]/40 hover:bg-agrivive-wash/70"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Seller Photo Avatar with Fallback Initials */}
                      <div className="relative isolate size-[44px] shrink-0 overflow-hidden rounded-full ring-2 ring-neutral-200/80 transition-transform duration-200 group-hover:scale-105 group-hover:ring-agrivive-primary/40">
                        <div className="absolute inset-0 flex items-center justify-center bg-agrivive-mist font-heading text-sm font-bold text-agrivive-primary">
                          {seller.initials}
                        </div>
                        {seller.avatar ? (
                          <img
                            src={seller.avatar}
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : null}
                      </div>

                      <div className="min-w-0 flex-1">
                        {/* Name & Star Rating Badge */}
                        <div className="flex items-center gap-1.5">
                          <span className="font-heading text-sm font-bold text-agrivive-ink transition-colors group-hover:text-agrivive-primary truncate">
                            {seller.name}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-agrivive-terracotta/15 px-1.5 py-0.5 text-xs font-bold text-amber-700">
                            ⭐ {seller.rating}
                          </span>
                        </div>

                        {/* Listings & Distance */}
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-agrivive-stone">
                          <span className="font-semibold text-neutral-800 shrink-0">
                            {seller.count} {seller.count === 1 ? "listing" : "listings"}
                          </span>
                          <span className="text-neutral-300">•</span>
                          <span className="truncate">{seller.distance}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right Action Chevron */}
                    <div
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                        isSelected
                          ? "bg-agrivive-primary text-white shadow-sm"
                          : "bg-neutral-100 text-neutral-400 group-hover:bg-agrivive-primary group-hover:text-white"
                      }`}
                    >
                      <ChevronRight className="size-4" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Embedded Map aligned with Near you and stall list */}
        <div className="relative isolate z-0 flex h-[460px] w-full flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-agrivive-paper shadow-sm sm:h-[560px] lg:h-[640px]">
          {/* Map Top-Right Expand Overlay Button */}
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="absolute top-3 right-3 z-10 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-neutral-200/90 bg-white/95 px-3 py-1.5 text-xs font-semibold text-agrivive-ink shadow-sm backdrop-blur-xs transition hover:bg-white hover:text-agrivive-primary hover:shadow-md active:scale-95 cursor-pointer"
            title="Expand map in full modal view"
          >
            <Maximize2 className="size-3.5 text-agrivive-primary" />
            <span>Expand</span>
          </button>

          <InteractiveSellerMap
            {...props}
            hideHeader
            mapHeightClassName="h-[460px] w-full bg-agrivive-background sm:h-[560px] lg:h-[640px]"
          />
        </div>
      </div>

      {/* Full Map Modal */}
      {isModalOpen ? (
        <SellerMapModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          {...props}
        />
      ) : null}
    </section>
  );
}
