"use client";

import { useSearchParams } from "next/navigation";
import { CheckoutConfirmation } from "./CheckoutConfirmation";
import { CheckoutReview } from "./CheckoutReview";

export function CheckoutView() {
  const params = useSearchParams();
  const checkoutId = params?.get("checkout");
  const orderId = params?.get("order");
  const productId = params?.get("productId");
  const quantity = params?.get("quantity");

  if (checkoutId || orderId) {
    return <CheckoutConfirmation checkoutId={checkoutId} orderId={orderId} />;
  }

  return <CheckoutReview productId={productId} quantity={quantity} />;
}
