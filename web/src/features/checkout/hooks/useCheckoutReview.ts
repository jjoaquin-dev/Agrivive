"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createCartCheckout } from "@/src/features/cart/api/cart";
import { useCart } from "@/src/features/cart/CartProvider";
import { getMarketplaceProduct } from "@/src/features/marketplace/api/marketplace";
import type { MarketplaceProduct } from "@/src/features/marketplace/types";
import { createBuyerOrder } from "@/src/features/orders/api/orders";
import { getReservationTerms, type ReservationTerms } from "@/src/features/reservation/api/reservation";
import type { ReserveSeller } from "@/src/features/reservation/components/ReservePickupModal";
import { useReservationStatus } from "@/src/features/reservation/useReservationStatus";
import { ApiError, isAbortError } from "@/src/lib/api";
import { authClient } from "@/src/lib/auth-client";

export type SellerTermsState = ReservationTerms | { error: string };

export function useCheckoutReview(productId: string | null, quantity: string | null) {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { items, isReady: cartReady, refreshItem, removeItem, clear } = useCart();
  const reservationStatus = useReservationStatus();
  const [singleProduct, setSingleProduct] = useState<MarketplaceProduct | null>(null);
  const [singleLoading, setSingleLoading] = useState(Boolean(productId));
  const [singleError, setSingleError] = useState("");
  const [terms, setTerms] = useState<Record<string, SellerTermsState>>({});
  const [excludedSellers, setExcludedSellers] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const isSingle = Boolean(productId);
  const qtyNumber = Math.max(0.01, Number(quantity || "1") || 1);

  useEffect(() => {
    if (sessionPending || session?.user) return;
    const nextUrl = isSingle && productId
      ? `/checkout?productId=${encodeURIComponent(productId)}&quantity=${encodeURIComponent(String(qtyNumber))}`
      : "/checkout";
    router.replace(`/login?next=${encodeURIComponent(nextUrl)}`);
  }, [sessionPending, session?.user, isSingle, productId, qtyNumber, router]);

  useEffect(() => {
    if (!productId) {
      setSingleProduct(null);
      setSingleLoading(false);
      return;
    }
    const controller = new AbortController();
    setSingleLoading(true);
    setSingleError("");
    getMarketplaceProduct(productId, controller.signal)
      .then((res) => setSingleProduct(res))
      .catch((reason) => {
        if (!isAbortError(reason)) setSingleError(reason instanceof ApiError ? reason.message : "Could not load listing.");
      })
      .finally(() => { if (!controller.signal.aborted) setSingleLoading(false); });
    return () => controller.abort();
  }, [productId]);

  const sellers: ReserveSeller[] = useMemo(() => {
    if (isSingle) {
      if (!singleProduct) return [];
      const clampedQty = Math.min(qtyNumber, Math.max(0.01, Number(singleProduct.productQty) || qtyNumber));
      const price = Number(singleProduct.productPrice);
      return [{
        sellerId: singleProduct.seller.id,
        shopName: singleProduct.seller.shopName,
        address: singleProduct.seller.detailAddress,
        items: [{ id: singleProduct.id, name: singleProduct.productName, imageUrl: singleProduct.imageUrl, productType: singleProduct.productType, quantity: clampedQty, unit: singleProduct.scalingType, price }],
        amount: price * clampedQty,
      }];
    }
    const bySeller = new Map<string, typeof items>();
    for (const item of items) {
      const group = bySeller.get(item.seller.id) ?? [];
      group.push(item);
      bySeller.set(item.seller.id, group);
    }
    return Array.from(bySeller.values()).map((group) => ({
      sellerId: group[0]!.seller.id,
      shopName: group[0]!.seller.shopName,
      address: group[0]!.seller.detailAddress,
      items: group.map((item) => ({
        id: item.id, name: item.productName, imageUrl: item.imageUrl, productType: item.productType,
        quantity: item.quantity, unit: item.scalingType, price: Number(item.productPrice),
      })),
      amount: group.reduce((sum, item) => sum + Number(item.productPrice) * item.quantity, 0),
    }));
  }, [isSingle, singleProduct, qtyNumber, items]);

  const sellerKey = sellers.map((s) => s.sellerId).join(",");
  useEffect(() => {
    if (!sellerKey || !session?.user) return;
    const controller = new AbortController();
    setTerms({});
    sellers.forEach((seller) => {
      getReservationTerms(seller.sellerId, controller.signal)
        .then((res) => setTerms((prev) => ({ ...prev, [seller.sellerId]: res })))
        .catch((reason) => {
          if (isAbortError(reason)) return;
          setTerms((prev) => ({ ...prev, [seller.sellerId]: { error: reason instanceof ApiError ? reason.message : "Could not check stall hours." } }));
        });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sellerKey, session?.user?.id]);

  const activeSellers = sellers.filter((s) => !excludedSellers.includes(s.sellerId));
  const totalAmount = activeSellers.reduce((sum, s) => sum + (s.amount ?? 0), 0);
  const totalItems = activeSellers.reduce((sum, s) => sum + s.items.length, 0);
  const termsReady = activeSellers.length > 0 && activeSellers.every((s) => terms[s.sellerId] && !("error" in terms[s.sellerId]!));
  const blockedReason = reservationStatus && !reservationStatus.canReserve ? reservationStatus.reason : null;

  function toggleSeller(sellerId: string) {
    setExcludedSellers((curr) => (curr.includes(sellerId) ? curr.filter((id) => id !== sellerId) : [...curr, sellerId]));
  }

  async function handleConfirm() {
    if (!activeSellers.length || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      if (isSingle && singleProduct) {
        const orderQty = Number(activeSellers[0]!.items[0]!.quantity);
        const order = await createBuyerOrder(singleProduct.id, orderQty, crypto.randomUUID());
        removeItem(singleProduct.id);
        router.replace(`/checkout?order=${encodeURIComponent(order.id)}`);
        return;
      }
      const chosenIds = new Set(activeSellers.map((s) => s.sellerId));
      const chosenItems = items.filter((item) => chosenIds.has(item.seller.id));
      const result = await createCartCheckout(chosenItems.map((i) => ({ productId: i.id, quantity: i.quantity })), crypto.randomUUID());
      if (chosenItems.length === items.length) clear(); else chosenItems.forEach((i) => removeItem(i.id));
      router.replace(`/checkout?checkout=${encodeURIComponent(result.checkoutId)}`);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        router.replace("/login?next=%2Fcheckout");
        return;
      }
      if (reason instanceof ApiError && reason.status === 409 && !isSingle) {
        const fresh = await Promise.all(items.map((item) => getMarketplaceProduct(item.id).catch(() => null)));
        fresh.forEach((p) => { if (p) refreshItem(p); });
        setSubmitError("Some listing prices or quantities changed. Review your updated items and confirm again.");
      } else {
        setSubmitError(reason instanceof ApiError ? reason.message : "Could not complete your reservation. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return {
    isSingle,
    loading: sessionPending || (!isSingle && !cartReady) || (isSingle && singleLoading),
    singleError,
    sellers,
    activeSellers,
    excludedSellers,
    terms,
    totalAmount,
    totalItems,
    termsReady,
    blockedReason,
    warning: reservationStatus?.warning ?? null,
    submitting,
    submitError,
    toggleSeller,
    handleConfirm,
  };
}
