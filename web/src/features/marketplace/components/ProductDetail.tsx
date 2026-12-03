"use client";

import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { usePolling } from "@/src/lib/usePolling";
import { ApiError, isAbortError } from "@/src/lib/api";
import { useCart } from "@/src/features/cart/CartProvider";
import { useReservationStatus } from "@/src/features/reservation/useReservationStatus";
import { getMarketplaceProduct } from "../api/marketplace";
import type { MarketplaceProduct } from "../types";
import { ProductMediaGallery } from "./ProductMediaGallery";
import { ProductAbout } from "./ProductAbout";
import { ProductInfoCard } from "./ProductInfoCard";
import { ProductReviewsSection } from "./ProductReviewsSection";
import { ProductQuestionsSection } from "./ProductQuestionsSection";

export function ProductDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params?.id ?? "";
  const [product, setProduct] = useState<MarketplaceProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [orderError, setOrderError] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const { addItem } = useCart();
  const reservation = useReservationStatus();

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    getMarketplaceProduct(productId, controller.signal)
      .then((result) => {
        if (!active) return;
        setProduct(result);
        const savedQuantity = new URLSearchParams(window.location.search).get("quantity");
        setQuantity(savedQuantity && Number(savedQuantity) > 0 ? savedQuantity : "1");
      })
      .catch((reason: unknown) => {
        if (!active || isAbortError(reason)) return;
        setError(reason instanceof ApiError ? reason.message : "We could not load this listing.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [productId]);

  // Quiet refresh so stock, price and sold-out changes show without a reload. The typed quantity is kept.
  usePolling(async (signal) => {
    const latest = await getMarketplaceProduct(productId, signal);
    if (!signal.aborted) setProduct(latest);
  }, {
    enabled: Boolean(product) && !loading,
    intervalMs: 15_000,
    runImmediately: false,
    shouldStop: (reason) => reason instanceof ApiError && reason.status === 404,
    live: { productId, match: (event) => event.type === "product.changed" && event.productId === productId },
  });

  function promptBuyNow() {
    if (!product) return;
    const parsedQuantity = Number(quantity);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity < 0.01 || parsedQuantity > Number(product.productQty)) {
      setOrderError("Enter a quantity that is available for this listing.");
      return;
    }
    setOrderError("");
    router.push(`/checkout?productId=${encodeURIComponent(product.id)}&quantity=${encodeURIComponent(String(parsedQuantity))}`);
  }

  function handleAddToCart() {
    if (!product) return;
    const parsedQuantity = Number(quantity);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity < 0.01 || parsedQuantity > Number(product.productQty)) {
      setCartMessage("Enter a quantity that is available for this listing.");
      return;
    }
    addItem(product, parsedQuantity);
    setCartMessage(`${product.productName} was added to your cart.`);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-agrivive-paper px-6 py-6 text-foreground">
        <div className="mx-auto max-w-7xl">
          <div className="h-[540px] animate-pulse rounded-2xl border border-agrivive-line bg-white" />
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-agrivive-paper px-6 py-6 text-foreground">
        <div className="mx-auto max-w-xl rounded-2xl border border-agrivive-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold">We could not find that listing.</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error || "It may have been removed or is no longer visible."}</p>
          <Link href="/marketplace" className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-agrivive-primary px-4 text-sm font-semibold text-white hover:bg-agrivive-primary/90">
            <ArrowLeft className="size-4" />Back to Marketplace
          </Link>
        </div>
      </main>
    );
  }

  const soldOut = product.availability === "sold_out" || Number(product.productQty) <= 0;

  return (
    <main className="min-h-[calc(100vh-72px)] bg-agrivive-paper px-4 py-6 sm:px-6 text-foreground">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <Breadcrumbs items={[{ label: "Product", href: "/marketplace" }, { label: product.productName }]} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
          {/* Photo & video gallery: left, two parts. On phones the order is media, buying card, About. */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-agrivive-border bg-white p-3.5 shadow-sm sm:p-4 lg:col-span-2 lg:row-start-1">
            <ProductMediaGallery
              media={product.media}
              fallbackImageUrl={product.imageUrl}
              productName={product.productName}
              category={product.productType}
            />
          </div>

          {/* Right: buying card, beside the photo and the About block */}
          <div className="lg:sticky lg:top-6 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <ProductInfoCard
            product={product}
            quantity={quantity}
            setQuantity={setQuantity}
            soldOut={soldOut}
            ordering={false}
            orderError={orderError}
            cartMessage={cartMessage}
            onAddToCart={handleAddToCart}
            onBuyNow={promptBuyNow}
            reserveBlockedReason={reservation && !reservation.canReserve ? reservation.reason : null}
            reserveWarning={reservation?.warning ?? null}
          />
          </div>

          {/* About this item, under the photo with placeholders when fields are unset. */}
          <div className="lg:col-span-2 lg:row-start-2">
            <ProductAbout product={product} />
          </div>
        </div>

        <ProductReviewsSection productId={product.id} />
        <ProductQuestionsSection productId={product.id} productName={product.productName} />
      </div>
    </main>
  );
}
