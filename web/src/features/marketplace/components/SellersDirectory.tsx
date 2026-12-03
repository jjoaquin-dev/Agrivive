"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LocateFixed, MapPin, Search, Store } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { PageContainer } from "@/src/components/PageContainer";
import { ApiError, isAbortError } from "@/src/lib/api";
import { listMarketplaceSellersMap } from "../api/seller-map";
import type { MarketplaceSellerMapResult } from "../types";
import { SellerDirectoryCard } from "./SellerDirectoryCard";

type SellerSort = "rating" | "listings" | "nearest" | "name";

export function SellersDirectory() {
  const [sellers, setSellers] = useState<MarketplaceSellerMapResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SellerSort>("rating");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);

  const loadSellers = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    if (coords) {
      params.set("latitude", String(coords.lat));
      params.set("longitude", String(coords.lng));
      params.set("radiusKm", "25");
    }
    try {
      const response = await listMarketplaceSellersMap(params, signal);
      setSellers(response.sellers);
    } catch (reason) {
      if (isAbortError(reason)) return;
      setError(reason instanceof ApiError ? reason.message : "Could not load local stalls right now.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [coords]);

  useEffect(() => {
    const controller = new AbortController();
    void loadSellers(controller.signal);
    return () => controller.abort();
  }, [loadSellers]);

  function handleUseLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocationBusy(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
        setSortBy("nearest");
        setLocationBusy(false);
      },
      () => setLocationBusy(false),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  const visibleSellers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? sellers.filter((s) =>
        s.shopName.toLowerCase().includes(q)
        || s.name.toLowerCase().includes(q)
        || s.detailAddress.toLowerCase().includes(q))
      : sellers;

    return [...filtered].sort((a, b) => {
      if (sortBy === "nearest") return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      if (sortBy === "listings") return b.productCount - a.productCount || a.shopName.localeCompare(b.shopName);
      if (sortBy === "name") return a.shopName.localeCompare(b.shopName);
      const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0);
      return ratingDiff || b.productCount - a.productCount;
    });
  }, [sellers, search, sortBy]);

  const totalListings = useMemo(() => sellers.reduce((sum, s) => sum + s.productCount, 0), [sellers]);

  return (
    <main className="min-h-[calc(100dvh-72px)] bg-agrivive-paper py-6 text-foreground sm:py-8 lg:py-10">
      <PageContainer className="space-y-6">
        <Breadcrumbs items={[{ label: "Marketplace", href: "/marketplace" }, { label: "Sellers" }]} />

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="rounded-2xl border border-agrivive-line bg-white p-6 shadow-xs sm:p-7">
            <p className="type-eyebrow text-agrivive-primary">Local public market stalls</p>
            <h1 className="mt-1.5 font-heading text-3xl font-bold tracking-tight text-agrivive-ink sm:text-4xl">
              Meet Davao&apos;s fresh produce sellers
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-600">
              Browse verified stalls directly, check pickup locations and ratings, and shop surplus produce from the farms and markets nearest to you.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-agrivive-sage/50 bg-agrivive-mist px-3.5 py-1.5 text-xs font-semibold text-agrivive-forest">
                <Store className="size-3.5" aria-hidden="true" />
                {sellers.length} active {sellers.length === 1 ? "stall" : "stalls"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-agrivive-line bg-agrivive-wash px-3.5 py-1.5 text-xs font-semibold text-agrivive-ink">
                <MapPin className="size-3.5 text-agrivive-primary" aria-hidden="true" />
                {totalListings} live produce listings
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-agrivive-line bg-white p-5 shadow-xs">
            <div className="space-y-2">
              <label htmlFor="seller-directory-search" className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                Search stalls or locations
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-neutral-500" aria-hidden="true" />
                <Input
                  id="seller-directory-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Stall name, owner, or market street..."
                  className="h-11 rounded-xl border-agrivive-line bg-agrivive-wash pl-10 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Sort stalls">
                {([
                  { value: "rating", label: "Top rated" },
                  { value: "listings", label: "Most listings" },
                  { value: "nearest", label: "Nearest" },
                  { value: "name", label: "A-Z" },
                ] as const).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={sortBy === opt.value}
                    onClick={() => (opt.value === "nearest" && !coords ? handleUseLocation() : setSortBy(opt.value))}
                    className={`min-h-10 rounded-full border px-3 text-xs font-semibold transition cursor-pointer ${
                      sortBy === opt.value
                        ? "border-agrivive-primary bg-agrivive-primary text-white"
                        : "border-agrivive-line bg-white text-agrivive-ink hover:bg-agrivive-wash"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locationBusy}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-agrivive-primary/30 bg-agrivive-mist px-3 text-xs font-semibold text-agrivive-forest hover:bg-agrivive-mist/80 cursor-pointer"
              >
                <LocateFixed className="size-3.5" aria-hidden="true" />
                <span>{locationBusy ? "Locating..." : coords ? "Location on" : "Near me"}</span>
              </button>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => <Skeleton key={item} className="h-64 rounded-2xl" />)}
          </div>
        ) : error ? (
          <Alert variant="destructive" className="rounded-2xl bg-white">
            <AlertTitle>Sellers could not load</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
            <Button type="button" variant="outline" className="mt-3 min-h-11" onClick={() => void loadSellers()}>Try again</Button>
          </Alert>
        ) : visibleSellers.length === 0 ? (
          <Empty className="rounded-2xl border border-agrivive-line bg-white py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon"><Store /></EmptyMedia>
              <EmptyTitle>No matching stalls</EmptyTitle>
              <EmptyDescription>Try another keyword or clear your search filter.</EmptyDescription>
            </EmptyHeader>
            {search
              ? <Button type="button" variant="outline" className="min-h-11" onClick={() => setSearch("")}>Clear search</Button>
              : <Button render={<Link href="/marketplace" />} nativeButton={false} className="min-h-11">Browse produce</Button>}
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleSellers.map((seller, index) => (
              <SellerDirectoryCard key={seller.id} seller={seller} featured={index === 0 && visibleSellers.length >= 4 && !search} />
            ))}
          </div>
        )}
      </PageContainer>
    </main>
  );
}
