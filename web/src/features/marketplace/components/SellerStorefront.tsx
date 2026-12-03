"use client";

import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLiveEvent } from "@/src/lib/useLiveEvent";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Store } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/src/components/PageContainer";
import { ApiError, isAbortError } from "@/src/lib/api";
import { getMarketplaceSeller, listMarketplaceProducts } from "../api/marketplace";
import type { MarketplaceProduct, MarketplaceSellerProfile, MarketplaceSortBy } from "../types";
import { ProductCard } from "./ProductCard";
import { SellerProductsToolbar } from "./SellerProductsToolbar";
import { SellerReviewsSection } from "./SellerReviewsSection";
import { SellerStallMediaGallery } from "./SellerStallMediaGallery";
import { SellerStorefrontHeader } from "./SellerStorefrontHeader";

function StorefrontLoading() {
  return (
    <main className="min-h-[calc(100vh-72px)] bg-background py-6 lg:py-8" aria-label="Loading seller page" aria-busy="true">
      <PageContainer>
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="mt-8 h-8 w-56" />
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => <Skeleton key={item} className="h-[380px] rounded-2xl" />)}
        </div>
      </PageContainer>
    </main>
  );
}

export function SellerStorefront() {
  const sellerId = useParams<{ id: string }>()?.id ?? "";
  const [seller, setSeller] = useState<MarketplaceSellerProfile | null>(null);
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortBy, setSortBy] = useState<MarketplaceSortBy>("newest");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [loadMoreError, setLoadMoreError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const loadMoreController = useRef<AbortController | null>(null);
  const loadedSellerId = useRef<string | null>(null);

  const buildQuery = useCallback((cursor?: string) => {
    const query = new URLSearchParams({ sellerId, limit: "12", sortBy });
    if (categoryFilter) query.set("productType", categoryFilter);
    if (cursor) query.set("cursor", cursor);
    return query;
  }, [categoryFilter, sellerId, sortBy]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setLoadingMore(false);
    setError("");
    setLoadMoreError("");
    if (loadedSellerId.current !== sellerId) { setSeller(null); setProducts([]); setNextCursor(null); loadedSellerId.current = sellerId; }
    Promise.all([getMarketplaceSeller(sellerId, controller.signal), listMarketplaceProducts(buildQuery(), controller.signal)])
      .then(([sellerResult, listingResult]) => {
        if (!active) return;
        setSeller(sellerResult);
        setProducts(listingResult.products);
        setNextCursor(listingResult.nextCursor);
      })
      .catch((reason: unknown) => {
        if (!active || isAbortError(reason)) return;
        if (reason instanceof ApiError && reason.status === 404) { setSeller(null); setProducts([]); setNextCursor(null); }
        setError(reason instanceof ApiError ? reason.message : "We could not load this seller page.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); loadMoreController.current?.abort(); loadMoreController.current = null; };
  }, [buildQuery, sellerId, retryKey]);

  const productsShown = useRef(0);
  productsShown.current = products.length;
  const refreshQuietly = useCallback(() => {
    if (!sellerId || productsShown.current > 12) return;
    Promise.all([getMarketplaceSeller(sellerId), listMarketplaceProducts(buildQuery())])
      .then(([sellerResult, listingResult]) => {
        if (productsShown.current > 12) return;
        setSeller(sellerResult);
        setProducts(listingResult.products);
        setNextCursor(listingResult.nextCursor);
      })
      .catch(() => {});
  }, [buildQuery, sellerId]);
  useLiveEvent(refreshQuietly, { enabled: Boolean(seller) && !loading, feed: true, match: (event) => event.type === "marketplace.changed" });

  async function loadMore() {
    if (!sellerId || !nextCursor || loadingMore) return;
    const controller = new AbortController();
    loadMoreController.current = controller;
    setLoadingMore(true);
    setLoadMoreError("");
    try {
      const result = await listMarketplaceProducts(buildQuery(nextCursor), controller.signal);
      setProducts((current) => [...current, ...result.products]);
      setNextCursor(result.nextCursor);
    } catch (reason) {
      if (!isAbortError(reason)) setLoadMoreError(reason instanceof ApiError ? reason.message : "We could not load more products.");
    } finally {
      if (loadMoreController.current === controller) { loadMoreController.current = null; setLoadingMore(false); }
    }
  }

  if ((loading && !seller) || (seller && seller.id !== sellerId)) return <StorefrontLoading />;

  return (
    <main className="min-h-[calc(100vh-72px)] bg-background py-6 text-foreground sm:py-8 lg:py-10">
      <PageContainer>
        <Breadcrumbs items={[
          { label: "Marketplace", href: "/marketplace" },
          { label: "Sellers", href: "/sellers" },
          { label: seller?.shopName ?? "Stall" },
        ]} />

        {!seller ? (
          <Alert variant="destructive" className="mt-6">
            <AlertTitle>Seller page could not load</AlertTitle>
            <AlertDescription>{error || "We could not find this seller."}</AlertDescription>
            <Button type="button" variant="outline" className="mt-3" onClick={() => setRetryKey((current) => current + 1)}>Try again</Button>
          </Alert>
        ) : (
          <>
            {error ? (
              <Alert variant="destructive" className="mt-5">
                <AlertTitle>Seller page could not refresh</AlertTitle>
                <AlertDescription>Showing the last seller details we loaded. Availability may have changed.</AlertDescription>
                <Button type="button" variant="outline" className="mt-3 min-h-11" onClick={() => setRetryKey((current) => current + 1)}>Try again</Button>
              </Alert>
            ) : null}

            <SellerStorefrontHeader seller={seller} productCount={products.length} />
            <SellerStallMediaGallery media={seller.media} shopName={seller.shopName} />
            {loading ? <p role="status" className="mt-3 text-sm text-muted-foreground">Updating seller details…</p> : null}

            <section aria-labelledby="seller-products-heading" className="pt-8">
              <SellerProductsToolbar
                count={products.length}
                categoryFilter={categoryFilter}
                sortBy={sortBy}
                onCategoryChange={setCategoryFilter}
                onSortChange={setSortBy}
              />

              {products.length === 0 ? (
                <Empty className="border-y py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon"><Store /></EmptyMedia>
                    <EmptyTitle>No matching products</EmptyTitle>
                    <EmptyDescription>
                      {categoryFilter ? "No listings match that category at this stall right now." : "This seller has no produce for sale right now. Browse the marketplace to find other local sellers."}
                    </EmptyDescription>
                  </EmptyHeader>
                  {categoryFilter ? (
                    <Button type="button" variant="outline" onClick={() => setCategoryFilter("")} className="min-h-11">Show all categories</Button>
                  ) : (
                    <Button render={<Link href="/marketplace" />} nativeButton={false}>Browse marketplace</Button>
                  )}
                </Empty>
              ) : (
                <>
                  <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${error || loading ? "pointer-events-none opacity-70" : ""}`} inert={Boolean(error || loading)}>
                    {products.map((product) => <ProductCard key={product.id} product={product} />)}
                  </div>
                  {nextCursor ? (
                    <div className="flex flex-col items-center gap-3 pt-7">
                      {loadMoreError ? (
                        <Alert variant="destructive" className="w-full max-w-xl">
                          <AlertDescription>{loadMoreError}</AlertDescription>
                          <Button type="button" variant="outline" className="mt-3" onClick={loadMore}>Try again</Button>
                        </Alert>
                      ) : (
                        <Button type="button" variant="outline" className="min-h-12" onClick={loadMore} disabled={loadingMore}>
                          {loadingMore ? "Loading products…" : "Load more products"}
                        </Button>
                      )}
                    </div>
                  ) : null}
                </>
              )}
            </section>

            <SellerReviewsSection sellerId={seller.id} />
          </>
        )}
      </PageContainer>
    </main>
  );
}
