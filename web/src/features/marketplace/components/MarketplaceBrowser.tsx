"use client";

import { Suspense, useCallback, useState } from "react";
import { MapPin, ShoppingBag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/src/components/PageContainer";
import { useMarketplaceBrowser } from "../hooks/useMarketplaceBrowser";
import { MarketplaceFooter } from "./MarketplaceFooter";
import { MarketplaceHero } from "./MarketplaceHero";
import { MarketplaceMapTab } from "./MarketplaceMapTab";
import { MarketplaceProductsTab } from "./MarketplaceProductsTab";

function BrowserFallback() {
  return (
    <main className="min-h-screen bg-agrivive-paper py-8">
      <PageContainer>
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="mt-6 h-36 w-full rounded-2xl" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => <Skeleton key={item} className="h-96 rounded-2xl" />)}
        </div>
      </PageContainer>
    </main>
  );
}

function MarketplaceBrowserContent() {
  const browser = useMarketplaceBrowser();
  const [selectedSellerId, setSelectedSellerId] = useState<string | null>(null);
  const mapParams = new URLSearchParams(browser.searchKey);

  const handleSelectSellerFromCard = useCallback((sellerId: string) => {
    setSelectedSellerId(sellerId);
    browser.handleTabChange("map");
  }, [browser.handleTabChange]);

  return (
    <div className="flex min-h-[calc(100vh-68px)] flex-col bg-agrivive-paper">
      <main className="flex-1 py-6 text-foreground lg:py-8">
        <PageContainer className="space-y-8 lg:space-y-10">
          <MarketplaceHero
            searchInput={browser.searchInput}
            onSearchInputChange={browser.setSearchInput}
            onSearchSubmit={browser.handleSearch}
          />

          <div
            role="tablist"
            aria-label="Marketplace view"
            className="inline-flex w-full sm:w-auto rounded-2xl border border-agrivive-line bg-white p-1.5 shadow-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={browser.activeTab === "products"}
              onClick={() => browser.handleTabChange("products")}
              className={`inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors cursor-pointer ${
                browser.activeTab === "products"
                  ? "bg-agrivive-primary text-white shadow-xs"
                  : "text-agrivive-ink hover:bg-agrivive-wash"
              }`}
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              <span>Products</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={browser.activeTab === "map"}
              onClick={() => browser.handleTabChange("map")}
              className={`inline-flex min-h-11 flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors cursor-pointer ${
                browser.activeTab === "map"
                  ? "bg-agrivive-primary text-white shadow-xs"
                  : "text-agrivive-ink hover:bg-agrivive-wash"
              }`}
            >
              <MapPin className="size-4" aria-hidden="true" />
              <span>Explore Map</span>
            </button>
          </div>

          {browser.activeTab === "products" ? (
            <MarketplaceProductsTab
              products={browser.products}
              nextCursor={browser.nextCursor}
              loading={browser.loading}
              staleProducts={browser.staleProducts}
              loadingMore={browser.loadingMore}
              error={browser.error}
              filters={browser.filters}
              sortBy={browser.sortBy}
              searchQuery={browser.searchQuery}
              hasLocation={browser.hasLocation}
              locationStatus={browser.locationStatus}
              locationError={browser.locationError}
              selectedSellerId={selectedSellerId}
              onSortChange={browser.handleSortChange}
              onFilterChange={browser.handleFilterChange}
              onRemoveSearch={browser.handleRemoveSearch}
              onRemoveLocation={browser.handleRemoveLocation}
              onClearAll={browser.clearFilters}
              onUseLocation={browser.handleUseLocation}
              onUseCoordinates={browser.handleUseCoordinates}
              onRetry={browser.retry}
              onLoadMore={browser.handleLoadMore}
              onSelectSeller={handleSelectSellerFromCard}
            />
          ) : (
            <MarketplaceMapTab
              sellerMap={browser.sellerMap}
              sellerMapLoading={browser.sellerMapLoading}
              sellerMapError={browser.sellerMapError}
              filters={browser.filters}
              hasLocation={browser.hasLocation}
              locationStatus={browser.locationStatus}
              locationError={browser.locationError}
              latitude={mapParams.get("latitude") ? Number(mapParams.get("latitude")) : null}
              longitude={mapParams.get("longitude") ? Number(mapParams.get("longitude")) : null}
              radiusKm={mapParams.get("radiusKm") ? Number(mapParams.get("radiusKm")) : null}
              selectedSellerId={selectedSellerId}
              onSelectSeller={setSelectedSellerId}
              onRetrySellerMap={browser.retrySellerMap}
              onFilterChange={browser.handleFilterChange}
              onRemoveLocation={browser.handleRemoveLocation}
              onUseLocation={browser.handleUseLocation}
              onUseCoordinates={browser.handleUseCoordinates}
            />
          )}
        </PageContainer>
      </main>
      <MarketplaceFooter />
    </div>
  );
}

export function MarketplaceBrowser() {
  return (
    <Suspense fallback={<BrowserFallback />}>
      <MarketplaceBrowserContent />
    </Suspense>
  );
}
