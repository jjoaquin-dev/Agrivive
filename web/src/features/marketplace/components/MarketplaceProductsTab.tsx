"use client";

import type { MarketplaceProduct, MarketplaceSortBy } from "../types";
import { ActiveFilters } from "./ActiveFilters";
import { MarketplaceCategories } from "./MarketplaceCategories";
import { MarketplaceDealsRow } from "./MarketplaceDealsRow";
import type { MarketplaceFilterValues } from "./MarketplaceFilters";
import { MarketplaceProductGrid } from "./MarketplaceProductGrid";

const SORT_OPTIONS: { value: MarketplaceSortBy; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "lowest_price", label: "Lowest price" },
  { value: "newest", label: "Newest" },
  { value: "nearest", label: "Nearest" },
];

type MarketplaceProductsTabProps = {
  products: MarketplaceProduct[];
  nextCursor: string | null;
  loading: boolean;
  staleProducts: boolean;
  loadingMore: boolean;
  error: string;
  filters: MarketplaceFilterValues;
  sortBy: MarketplaceSortBy;
  searchQuery: string;
  hasLocation: boolean;
  locationStatus: "idle" | "loading" | "error";
  locationError: string;
  selectedSellerId: string | null;
  onSortChange: (sortBy: MarketplaceSortBy) => void;
  onFilterChange: (key: keyof MarketplaceFilterValues, value: string) => void;
  onRemoveSearch: () => void;
  onRemoveLocation: () => void;
  onClearAll: () => void;
  onUseLocation: (radius?: string) => void;
  onUseCoordinates: (lat: number, lng: number, radius?: string) => void;
  onRetry: () => void;
  onLoadMore: () => void;
  onSelectSeller: (sellerId: string) => void;
};

export function MarketplaceProductsTab(props: MarketplaceProductsTabProps) {
  return (
    <div role="tabpanel" aria-label="Products" className="space-y-8 lg:space-y-10">
      <MarketplaceCategories />
      <MarketplaceDealsRow />

      <section>
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="type-eyebrow text-agrivive-primary">Today&apos;s selection</p>
            <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-agrivive-ink">
              Surplus produce near you
            </h2>
            <p className="mt-0.5 text-xs text-agrivive-stone">
              {props.products.length} {props.products.length === 1 ? "listing" : "listings"} shown
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort products">
            <span className="text-xs font-semibold text-agrivive-stone">Sort by:</span>
            {SORT_OPTIONS.map((option) => {
              const active = props.sortBy === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => props.onSortChange(option.value)}
                  className={`min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-agrivive-primary bg-agrivive-primary text-white"
                      : "border-agrivive-line bg-white text-agrivive-ink hover:bg-agrivive-wash"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {props.sortBy === "nearest" && !props.hasLocation ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-agrivive-line bg-white p-4 text-xs">
            <p className="text-agrivive-ink">
              {props.locationStatus === "loading"
                ? "Finding your location so we can sort by nearest sellers..."
                : props.locationError || "Share your location or use Davao City center to sort by nearest sellers."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => props.onUseLocation(props.filters.radiusKm || "10")}
                className="min-h-11 rounded-xl border border-agrivive-primary px-3 font-semibold text-agrivive-primary hover:bg-agrivive-mist cursor-pointer"
              >
                Use my location
              </button>
              <button
                type="button"
                onClick={() => props.onUseCoordinates(7.0731, 125.6128, props.filters.radiusKm || "10")}
                className="min-h-11 rounded-xl bg-agrivive-primary px-3 font-semibold text-white hover:bg-agrivive-primaryPressed cursor-pointer"
              >
                Use Davao City center
              </button>
            </div>
          </div>
        ) : null}

        <div className="mb-6">
          <ActiveFilters
            filters={props.filters}
            search={props.searchQuery}
            hasLocation={props.hasLocation}
            onRemoveFilter={(key) => props.onFilterChange(key, "")}
            onRemoveSearch={props.onRemoveSearch}
            onRemoveLocation={props.onRemoveLocation}
            onClearAll={props.onClearAll}
          />
        </div>

        <MarketplaceProductGrid
          products={props.products}
          loading={props.loading}
          stale={props.staleProducts}
          loadingMore={props.loadingMore}
          error={props.error}
          nextCursor={props.nextCursor}
          onRetry={props.onRetry}
          onLoadMore={props.onLoadMore}
          selectedSellerId={props.selectedSellerId}
          onSelectSeller={props.onSelectSeller}
        />
      </section>
    </div>
  );
}
