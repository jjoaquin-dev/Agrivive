import type { CartItem } from "./types";

const CART_STORAGE_KEY = "agrivive:buyer-cart:v1";

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CartItem>;
  const seller = item.seller;
  return typeof item.id === "string"
    && typeof item.productName === "string"
    && typeof item.quantity === "number"
    && Number.isFinite(item.quantity)
    && item.quantity > 0
    && (typeof item.productQty === "string" || typeof item.productQty === "number")
    && !!seller
    && typeof seller.id === "string"
    && typeof seller.shopName === "string"
    && typeof seller.detailAddress === "string";
}

export function readLocalCart(): CartItem[] {
  try {
    if (typeof window === "undefined") return [];
    const stored = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

export function writeLocalCart(items: CartItem[]) {
  try {
    if (typeof window === "undefined") return;
    if (items.length === 0) window.localStorage.removeItem(CART_STORAGE_KEY);
    else window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or access issues
  }
}
