"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/src/lib/auth-client";
import type { MarketplaceProduct } from "@/src/features/marketplace/types";
import {
  addBuyerCartItem,
  clearBuyerCart,
  fetchBuyerCart,
  removeBuyerCartItem,
  syncBuyerCart,
  updateBuyerCartItem,
} from "./api/cart";
import { readLocalCart, writeLocalCart } from "./cartStorage";
import type { CartItem } from "./types";

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  isReady: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addItem: (product: MarketplaceProduct, quantity: number) => void;
  refreshItem: (product: MarketplaceProduct) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const roles = ((session?.user as { role?: string[] } | undefined)?.role) ?? [];
  const isBuyer = Boolean(session?.user && roles.includes("buyer"));
  const userId = session?.user?.id ?? null;

  const [items, setItems] = useState<CartItem[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const syncedUserRef = useRef<string | null>(null);

  useEffect(() => {
    if (sessionPending) return;
    if (!isBuyer || !userId) {
      syncedUserRef.current = null;
      setItems(readLocalCart());
      setIsReady(true);
      return;
    }

    const controller = new AbortController();
    let active = true;
    const localItems = readLocalCart();

    const loadServerCart = async () => {
      try {
        const result = localItems.length > 0 && syncedUserRef.current !== userId
          ? await syncBuyerCart(localItems.map((i) => ({ productId: i.id, quantity: i.quantity })))
          : await fetchBuyerCart(controller.signal);
        if (!active) return;
        syncedUserRef.current = userId;
        if (localItems.length > 0) writeLocalCart([]);
        setItems(result.items);
      } catch {
        if (active && syncedUserRef.current !== userId) setItems(localItems);
      } finally {
        if (active) setIsReady(true);
      }
    };

    void loadServerCart();
    return () => { active = false; controller.abort(); };
  }, [isBuyer, sessionPending, userId]);

  const reloadServerCart = useCallback(() => {
    if (!isBuyer) return;
    void fetchBuyerCart().then((res) => setItems(res.items)).catch(() => {});
  }, [isBuyer]);

  const addItem = useCallback((product: MarketplaceProduct, quantity: number) => {
    setItems((current) => {
      const maxQuantity = Number(product.productQty);
      const existing = current.find((item) => item.id === product.id);
      const nextQuantity = (existing?.quantity ?? 0) + quantity;
      const cappedQuantity = Number.isFinite(maxQuantity) ? Math.min(nextQuantity, maxQuantity) : nextQuantity;
      const next = existing
        ? current.map((item) => item.id === product.id ? { ...product, quantity: cappedQuantity } : item)
        : [...current, { ...product, quantity: cappedQuantity }];
      if (!isBuyer) writeLocalCart(next);
      return next;
    });
    if (isBuyer) {
      void addBuyerCartItem(product.id, quantity).then((res) => setItems(res.items)).catch(() => reloadServerCart());
    }
  }, [isBuyer, reloadServerCart]);

  const refreshItem = useCallback((product: MarketplaceProduct) => {
    setItems((current) => {
      const next = current.flatMap((item) => {
        if (item.id !== product.id) return [item];
        const maxQuantity = Number(product.productQty);
        const nextQuantity = Number.isFinite(maxQuantity) ? Math.min(item.quantity, maxQuantity) : item.quantity;
        return nextQuantity > 0 ? [{ ...product, quantity: nextQuantity }] : [];
      });
      if (!isBuyer) writeLocalCart(next);
      return next;
    });
  }, [isBuyer]);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((current) => {
      const next = current.flatMap((item) => {
        if (item.id !== productId) return [item];
        if (!Number.isFinite(quantity) || quantity <= 0) return [];
        const maxQuantity = Number(item.productQty);
        return [{ ...item, quantity: Number.isFinite(maxQuantity) ? Math.min(quantity, maxQuantity) : quantity }];
      });
      if (!isBuyer) writeLocalCart(next);
      return next;
    });
    if (isBuyer) {
      void updateBuyerCartItem(productId, Math.max(0, quantity)).then((res) => setItems(res.items)).catch(() => reloadServerCart());
    }
  }, [isBuyer, reloadServerCart]);

  const removeItem = useCallback((productId: string) => {
    setItems((current) => {
      const next = current.filter((item) => item.id !== productId);
      if (!isBuyer) writeLocalCart(next);
      return next;
    });
    if (isBuyer) {
      void removeBuyerCartItem(productId).then((res) => setItems(res.items)).catch(() => reloadServerCart());
    }
  }, [isBuyer, reloadServerCart]);

  const clear = useCallback(() => {
    writeLocalCart([]);
    setItems((current) => (current.length === 0 ? current : []));
    if (isBuyer) void clearBuyerCart().catch(() => {});
  }, [isBuyer]);

  const value = useMemo<CartContextValue>(() => ({
    items, itemCount: items.length, isReady, drawerOpen, setDrawerOpen,
    addItem, refreshItem, updateQuantity, removeItem, clear,
  }), [items, isReady, drawerOpen, addItem, refreshItem, updateQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
