"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, isAbortError } from "@/src/lib/api";
import { authClient } from "@/src/lib/auth-client";
import { useLiveEvent } from "@/src/lib/useLiveEvent";
import { getMarketplaceProduct, getMarketplaceSeller } from "../../marketplace/api/marketplace";
import { listConversations, type Conversation } from "../api";
import type { ConversationLaunchContext } from "../types";

const loginReturnPath = () => (typeof window === "undefined" ? "/messages" : `${window.location.pathname}${window.location.search}`);

export function useBuyerConversations(requestedProductId: string | null, requestedSellerId: string | null) {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [launchContext, setLaunchContext] = useState<ConversationLaunchContext | null>(null);
  const [launchLoading, setLaunchLoading] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const [active, archived] = await Promise.all([listConversations(signal), listConversations(signal, true)]);
      setItems([...active, ...archived]);
    } catch (reason) {
      if (isAbortError(reason)) return;
      if (reason instanceof ApiError && reason.status === 401) {
        router.replace(`/login?next=${encodeURIComponent(loginReturnPath())}`);
        return;
      }
      setError(reason instanceof ApiError ? reason.message : "We could not load your conversations.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [router]);

  const reloadQuietly = useCallback(() => {
    Promise.all([listConversations(), listConversations(undefined, true)])
      .then(([active, archived]) => setItems([...active, ...archived]))
      .catch(() => {});
  }, []);

  useLiveEvent(reloadQuietly, {
    enabled: Boolean(session?.user) && !loading,
    needsUser: true,
    match: (event) => event.type === "conversation.updated" || event.type === "message.created",
  });

  useEffect(() => {
    if (sessionPending) return;
    if (!session?.user) {
      router.replace(`/login?next=${encodeURIComponent(loginReturnPath())}`);
      return;
    }
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, router, session?.user?.id, sessionPending]);

  useEffect(() => {
    if (!requestedProductId && !requestedSellerId) {
      setLaunchContext(null);
      setLaunchLoading(false);
      return;
    }
    const controller = new AbortController();
    setLaunchLoading(true);
    setError("");
    const request = requestedProductId
      ? getMarketplaceProduct(requestedProductId, controller.signal).then((p) => ({
        contextType: "product" as const, contextId: p.id, sellerId: p.seller.id,
        sellerName: p.seller.name, sellerShopName: p.seller.shopName, sellerImage: p.seller.image ?? null,
        productId: p.id, productName: p.productName, productImageUrl: p.imageUrl,
        productPrice: p.productPrice, scalingType: p.scalingType, productQty: p.productQty,
      }))
      : getMarketplaceSeller(requestedSellerId!, controller.signal).then((s) => ({
        contextType: "seller" as const, contextId: s.id, sellerId: s.id,
        sellerName: s.shopName, sellerShopName: s.shopName, sellerImage: s.image,
        productId: null, productName: null, productImageUrl: null,
      }));

    void request
      .then((context) => { if (!controller.signal.aborted) setLaunchContext(context); })
      .catch((reason) => {
        if (!isAbortError(reason) && !controller.signal.aborted) setError(reason instanceof ApiError ? reason.message : "We could not open this conversation.");
      })
      .finally(() => { if (!controller.signal.aborted) setLaunchLoading(false); });
    return () => controller.abort();
  }, [requestedProductId, requestedSellerId]);

  return { items, loading, error, launchContext, launchLoading, load };
}
