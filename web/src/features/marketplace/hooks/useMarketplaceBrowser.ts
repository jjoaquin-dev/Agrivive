"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ApiError, isAbortError } from "@/src/lib/api";
import { usePolling } from "@/src/lib/usePolling";
import { listMarketplaceProducts } from "../api/marketplace";
import { listMarketplaceSellersMap } from "../api/seller-map";
import type { MarketplaceProduct, MarketplaceSellerMapResponse } from "../types";
import { useMarketplaceFilterParams } from "./useMarketplaceFilterParams";

export function useMarketplaceBrowser() {
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const searchKey = searchParams.toString();
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [sellerMap, setSellerMap] = useState<MarketplaceSellerMapResponse>({ sellers: [], unmappedSellerCount: 0 });
  const [sellerMapLoading, setSellerMapLoading] = useState(true);
  const [sellerMapError, setSellerMapError] = useState("");
  const [sellerMapRetryKey, setSellerMapRetryKey] = useState(0);
  const extraPagesLoaded = useRef(false);

  const {
    filters,
    sortBy,
    activeTab,
    hasLocation,
    navigateWithParams,
    handleFilterChange,
    handleSortChange,
    handleTabChange,
    clearFilters,
    locationStatus,
    locationError,
    handleRemoveLocation,
    handleUseLocation,
    handleUseCoordinates,
  } = useMarketplaceFilterParams();

  useEffect(() => {
    const params = new URLSearchParams(searchKey);
    setSearchInput(params.get("search") ?? "");
    params.delete("tab");
    if (params.get("sortBy") === "nearest" && (!params.get("latitude") || !params.get("longitude"))) {
      params.delete("sortBy");
    }
    const controller = new AbortController();
    let active = true;
    extraPagesLoaded.current = false;
    setLoading(true);
    setError("");
    listMarketplaceProducts(params, controller.signal)
      .then((result) => {
        if (active) {
          setProducts(result.products);
          setNextCursor(result.nextCursor);
          setResultKey(searchKey);
        }
      })
      .catch((reason: unknown) => {
        if (active && !isAbortError(reason)) {
          setError(reason instanceof ApiError ? reason.message : "We could not load the marketplace.");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [searchKey, retryKey]);

  useEffect(() => {
    // Query the seller directory using location parameters so stalls always appear
    const params = new URLSearchParams();
    const lat = searchParams.get("latitude");
    const lng = searchParams.get("longitude");
    const rad = searchParams.get("radiusKm");
    if (lat && lng) {
      params.set("latitude", lat);
      params.set("longitude", lng);
      if (rad) params.set("radiusKm", rad);
    }
    const controller = new AbortController();
    let active = true;
    setSellerMapLoading(true);
    setSellerMapError("");
    listMarketplaceSellersMap(params, controller.signal)
      .then((result) => { if (active) setSellerMap(result); })
      .catch((reason: unknown) => {
        if (active && !isAbortError(reason)) {
          setSellerMapError(reason instanceof ApiError ? reason.message : "We could not refresh the seller map.");
        }
      })
      .finally(() => { if (active) setSellerMapLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [searchParams.get("latitude"), searchParams.get("longitude"), searchParams.get("radiusKm"), sellerMapRetryKey]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams(searchKey);
    if (searchInput.trim()) params.set("search", searchInput.trim());
    else params.delete("search");
    navigateWithParams(params);
  }

  // Quiet refresh of the first page. Skipped once the buyer has loaded more pages, so the list never jumps.
  usePolling(async (signal) => {
    if (extraPagesLoaded.current) return;
    const params = new URLSearchParams(searchKey);
    params.delete("tab");
    if (params.get("sortBy") === "nearest" && (!params.get("latitude") || !params.get("longitude"))) {
      params.delete("sortBy");
    }
    const result = await listMarketplaceProducts(params, signal);
    if (signal.aborted || extraPagesLoaded.current) return;
    setProducts(result.products);
    setNextCursor(result.nextCursor);
  }, {
    enabled: resultKey === searchKey && !loading && !error,
    intervalMs: 30_000,
    runImmediately: false,
    live: { feed: true, match: (event) => event.type === "marketplace.changed" },
  });

  function handleRemoveSearch() {
    setSearchInput("");
    const params = new URLSearchParams(searchKey);
    params.delete("search");
    navigateWithParams(params);
  }

  async function handleLoadMore() {
    if (!nextCursor || loadingMore || resultKey !== searchKey) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams(searchKey);
      params.delete("tab");
      if (params.get("sortBy") === "nearest" && (!params.get("latitude") || !params.get("longitude"))) {
        params.delete("sortBy");
      }
      params.set("cursor", nextCursor);
      const result = await listMarketplaceProducts(params);
      extraPagesLoaded.current = true;
      setProducts((current) => [...current, ...result.products]);
      setNextCursor(result.nextCursor);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "We could not load more listings.");
    } finally {
      setLoadingMore(false);
    }
  }

  const filterProps = {
    values: filters,
    onChange: handleFilterChange,
  };

  return {
    searchKey,
    products,
    nextCursor,
    searchInput,
    setSearchInput,
    loading,
    staleProducts: products.length > 0 && (loading || resultKey !== searchKey || Boolean(error)),
    loadingMore,
    error,
    sellerMap,
    sellerMapLoading,
    sellerMapError,
    filters,
    sortBy,
    activeTab,
    searchQuery: searchParams.get("search") ?? "",
    hasLocation: Boolean(searchParams.get("latitude") && searchParams.get("longitude")),
    locationStatus,
    locationError,
    handleUseLocation,
    handleUseCoordinates,
    filterProps,
    handleSearch,
    handleFilterChange,
    handleSortChange,
    handleTabChange,
    handleRemoveSearch,
    handleRemoveLocation,
    clearFilters,
    handleLoadMore,
    retrySellerMap: () => setSellerMapRetryKey((current) => current + 1),
    retry: () => setRetryKey((current) => current + 1),
  };
}
