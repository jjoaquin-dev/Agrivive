"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight, Info, Loader2, ShoppingBag } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { PageContainer } from "@/src/components/PageContainer";
import { PICKUP_DISCLAIMER } from "@/src/features/reservation/api/reservation";
import { TrustAccessNotice } from "@/src/features/trust/components/TrustAccessNotice";
import { isTrustAccessMessage } from "@/src/lib/api";
import { formatPeso } from "@/src/lib/money";
import { useCheckoutReview } from "../hooks/useCheckoutReview";
import { CheckoutStallCard } from "./CheckoutStallCard";

export function CheckoutReview({ productId, quantity }: { productId: string | null; quantity: string | null }) {
  const {
    isSingle,
    loading,
    singleError,
    sellers,
    activeSellers,
    excludedSellers,
    terms,
    totalAmount,
    totalItems,
    termsReady,
    blockedReason,
    warning,
    submitting,
    submitError,
    toggleSeller,
    handleConfirm,
  } = useCheckoutReview(productId, quantity);

  if (loading) {
    return (
      <main className="min-h-[calc(100dvh-72px)] bg-agrivive-paper py-8">
        <PageContainer className="space-y-6">
          <Skeleton className="h-9 w-48 rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </PageContainer>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100dvh-72px)] bg-agrivive-paper py-6 text-foreground sm:py-8 lg:py-10">
      <PageContainer className="space-y-6">
        <Breadcrumbs items={[{ label: "Marketplace", href: "/marketplace" }, { label: "Checkout" }]} />

        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow text-agrivive-primary">Step 1 of 2 · Confirm pickup details</p>
            <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-agrivive-ink">
              Review &amp; confirm reservation
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Each stall gets its own official QR pickup pass. Pay in cash when collecting your items.
            </p>
          </div>
          <Link href={isSingle && productId ? `/marketplace/${productId}` : "/marketplace"} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-agrivive-primary hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{isSingle ? "Back to listing" : "Back to marketplace"}</span>
          </Link>
        </header>

        {singleError ? (
          <Alert variant="destructive" className="rounded-2xl bg-white"><AlertTitle>Listing unavailable</AlertTitle><AlertDescription>{singleError}</AlertDescription></Alert>
        ) : sellers.length === 0 ? (
          <Empty className="rounded-2xl border border-agrivive-line bg-white py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon"><ShoppingBag /></EmptyMedia>
              <EmptyTitle>Your checkout is empty</EmptyTitle>
              <EmptyDescription>Add fresh produce from local stalls before confirming a pickup reservation.</EmptyDescription>
            </EmptyHeader>
            <Button render={<Link href="/marketplace" />} nativeButton={false} className="min-h-11">Browse produce</Button>
          </Empty>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)] lg:items-start">
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <p className="flex items-start gap-2.5 rounded-2xl border border-[#F0C9B3] bg-[#FFF0E8] p-4 text-xs leading-relaxed text-[#7A2E0E]">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span><strong className="font-bold">Reminder: </strong>Missed pickups add trust points to your account and can pause future reservations.</span>
                </p>
                <p className="flex items-start gap-2.5 rounded-2xl border border-[#F0DFA8] bg-[#FFF8E6] p-4 text-xs leading-relaxed text-[#6B4E00]">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span><strong className="font-bold">Quality check: </strong>{PICKUP_DISCLAIMER}</span>
                </p>
              </div>

              {warning ? (
                <Alert className="rounded-2xl border-amber-300 bg-amber-50 text-amber-900">
                  <AlertTriangle className="size-4" />
                  <AlertDescription>{warning}</AlertDescription>
                </Alert>
              ) : null}

              {sellers.map((seller) => (
                <CheckoutStallCard
                  key={seller.sellerId}
                  seller={seller}
                  terms={terms[seller.sellerId]}
                  excluded={excludedSellers.includes(seller.sellerId)}
                  canToggleExclude={!isSingle && sellers.length > 1}
                  onToggleExclude={() => toggleSeller(seller.sellerId)}
                />
              ))}
            </div>

            <aside className="space-y-4 rounded-2xl border border-agrivive-line bg-white p-6 shadow-xs lg:sticky lg:top-24">
              <h2 className="font-heading text-lg font-bold text-agrivive-ink">Pickup summary</h2>
              <dl className="space-y-2 border-y border-neutral-100 py-3.5 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <dt>Selected stalls</dt>
                  <dd className="font-semibold text-agrivive-ink">{activeSellers.length}</dd>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <dt>Produce items</dt>
                  <dd className="font-semibold text-agrivive-ink">{totalItems}</dd>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <dt className="font-semibold text-agrivive-ink">Pay cash at pickup</dt>
                  <dd className="font-heading text-2xl font-bold text-agrivive-primary tabular-nums">{formatPeso(totalAmount)}</dd>
                </div>
              </dl>

              {blockedReason || (submitError && isTrustAccessMessage(submitError)) ? (
                <TrustAccessNotice message={blockedReason || submitError} />
              ) : submitError ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              ) : null}

              <Button
                type="button"
                disabled={!termsReady || submitting || Boolean(blockedReason)}
                onClick={() => void handleConfirm()}
                className="min-h-12 h-12 w-full rounded-xl bg-agrivive-primary text-sm font-semibold text-white hover:bg-agrivive-primary/90"
              >
                {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                <span>{submitting ? "Generating QR passes..." : "Confirm reservation & get QR"}</span>
                {!submitting ? <ArrowRight data-icon="inline-end" /> : null}
              </Button>

              <p className="text-center text-xs leading-relaxed text-neutral-600">
                Your pickup QR pass is generated immediately after confirmation.
              </p>
            </aside>
          </div>
        )}
      </PageContainer>
    </main>
  );
}
