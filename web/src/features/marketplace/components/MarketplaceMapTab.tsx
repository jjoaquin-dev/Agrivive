"use client";

import type { MarketplaceSellerMapResponse } from "../types";
import type { MarketplaceFilterValues } from "./MarketplaceFilters";
import { MarketplaceSellerSection } from "./MarketplaceSellerSection";

const MAP_DISTANCES = ["1", "3", "5", "10"];

type MarketplaceMapTabProps = {
  sellerMap: MarketplaceSellerMapResponse;
  sellerMapLoading: boolean;
  sellerMapError: string;
  filters: MarketplaceFilterValues;
  hasLocation: boolean;
  locationStatus: "idle" | "loading" | "error";
  locationError: string;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
  selectedSellerId: string | null;
  onSelectSeller: (sellerId: string) => void;
  onRetrySellerMap: () => void;
  onFilterChange: (key: keyof MarketplaceFilterValues, value: string) => void;
  onRemoveLocation: () => void;
  onUseLocation: (radius?: string) => void;
  onUseCoordinates: (lat: number, lng: number, radius?: string) => void;
};

export function MarketplaceMapTab(props: MarketplaceMapTabProps) {
  return (
    <div role="tabpanel" aria-label="Explore Map" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-agrivive-line bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-agrivive-stone">Distance in Davao City:</span>
          <button
            type="button"
            aria-pressed={!props.hasLocation}
            onClick={props.onRemoveLocation}
            className={`min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
              !props.hasLocation
                ? "border-agrivive-primary bg-agrivive-primary text-white"
                : "border-agrivive-line bg-white text-agrivive-ink hover:bg-agrivive-wash"
            }`}
          >
            All Davao City
          </button>
          {MAP_DISTANCES.map((km) => {
            const active = props.hasLocation && (props.filters.radiusKm || "10") === km;
            return (
              <button
                key={km}
                type="button"
                aria-pressed={active}
                onClick={() => props.onFilterChange("radiusKm", active ? "" : km)}
                className={`min-h-11 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-agrivive-primary bg-agrivive-primary text-white"
                    : "border-agrivive-line bg-white text-agrivive-ink hover:bg-agrivive-wash"
                }`}
              >
                Within {km} km
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => props.onUseLocation(props.filters.radiusKm || "10")}
            className="min-h-11 rounded-xl border border-agrivive-primary px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-mist cursor-pointer"
          >
            {props.locationStatus === "loading" ? "Locating..." : "Use my location"}
          </button>
          <button
            type="button"
            onClick={() => props.onUseCoordinates(7.0731, 125.6128, props.filters.radiusKm || "10")}
            className="min-h-11 rounded-xl border border-agrivive-line bg-agrivive-wash px-3.5 text-xs font-semibold text-agrivive-ink hover:bg-neutral-200/70 cursor-pointer"
          >
            Davao City center
          </button>
        </div>
      </div>

      {props.locationError ? (
        <p role="alert" className="text-xs text-destructive">{props.locationError}</p>
      ) : null}

      <div id="interactive-seller-map">
        <MarketplaceSellerSection
          sellers={props.sellerMap.sellers}
          unmappedSellerCount={props.sellerMap.unmappedSellerCount}
          latitude={props.latitude}
          longitude={props.longitude}
          radiusKm={props.radiusKm}
          selectedSellerId={props.selectedSellerId}
          loading={props.sellerMapLoading}
          error={props.sellerMapError}
          onSelectSeller={props.onSelectSeller}
          onRetry={props.onRetrySellerMap}
        />
      </div>
    </div>
  );
}
