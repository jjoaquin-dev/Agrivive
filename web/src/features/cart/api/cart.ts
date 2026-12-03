import { apiRequest } from "@/src/lib/api";
import type { CartCheckoutResponse, CartItem } from "../types";

type CartResponse = { items: CartItem[] };

export function fetchBuyerCart(signal?: AbortSignal) {
  return apiRequest<CartResponse>("/buyer/cart", { signal });
}

export function addBuyerCartItem(productId: string, quantity: number) {
  return apiRequest<CartResponse>("/buyer/cart/items", {
    method: "POST",
    body: JSON.stringify({ productId, quantity }),
  });
}

export function updateBuyerCartItem(productId: string, quantity: number) {
  return apiRequest<CartResponse>(`/buyer/cart/items/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });
}

export function removeBuyerCartItem(productId: string) {
  return apiRequest<CartResponse>(`/buyer/cart/items/${encodeURIComponent(productId)}`, {
    method: "DELETE",
  });
}

export function syncBuyerCart(items: Array<{ productId: string; quantity: number }>) {
  return apiRequest<CartResponse>("/buyer/cart/sync", {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export function clearBuyerCart() {
  return apiRequest<CartResponse>("/buyer/cart", { method: "DELETE" });
}

export function createCartCheckout(items: Array<{ productId: string; quantity: number }>, idempotencyKey: string) {
  return apiRequest<CartCheckoutResponse>("/buyer/checkouts", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ items }),
  });
}
