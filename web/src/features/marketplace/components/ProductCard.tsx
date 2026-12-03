"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { useCart } from "@/src/features/cart/CartProvider";
import type { MarketplaceProduct } from "../types";
import { ProductCardAction } from "./ProductCardAction";
import { ProductCardMedia } from "./ProductCardMedia";
import { ProductCardDetails } from "./ProductCardMeta";
import { ProductCardSellerRow } from "./ProductCardSellerRow";

export function ProductCard({
  product,
  selected = false,
  onSelectSeller,
  tallImage = false,
}: {
  product: MarketplaceProduct;
  selected?: boolean;
  onSelectSeller?: (sellerId: string) => void;
  tallImage?: boolean;
}) {
  const router = useRouter();
  const { items, addItem, updateQuantity, removeItem } = useCart();
  const cartItem = items.find((item) => item.id === product.id);
  const quantityInCart = cartItem?.quantity ?? 0;

  const soldOut = product.availability === "sold_out" || Number(product.productQty) <= 0;

  function handleAddToCart(qty: number) {
    if (soldOut) return;
    addItem(product, qty);
  }

  function handleCardClick(event: React.MouseEvent) {
    const target = event.target as HTMLElement;
    if (target.closest("button") || target.closest("a") || target.closest("input")) {
      return;
    }
    router.push(`/marketplace/${product.id}`);
  }

  return (
    <Card
      data-seller-id={product.seller.id}
      onClick={handleCardClick}
      className={`group relative flex h-full w-full max-w-none cursor-pointer flex-col justify-between overflow-hidden rounded-2xl bg-white p-3.5 transition-all duration-300 hover:-translate-y-1 ${
        selected
          ? "border-[1.5px] border-agrivive-primary shadow-[0_4px_20px_rgba(20,35,26,0.06)]"
          : "border-[1.5px] border-agrivive-border/80 shadow-[0_4px_20px_rgba(20,35,26,0.06)] hover:shadow-[0_8px_28px_rgba(20,35,26,0.09)]"
      }`}
    >
      <div className="flex flex-1 flex-col">
        <ProductCardSellerRow seller={product.seller} />
        <ProductCardMedia product={product} soldOut={soldOut} tall={tallImage} />
        <ProductCardDetails product={product} soldOut={soldOut} onSelectSeller={onSelectSeller} />
      </div>

      <div className="mt-2.5">
        <ProductCardAction
          product={product}
          soldOut={soldOut}
          quantityInCart={quantityInCart}
          onAddToCart={handleAddToCart}
          onChangeQuantity={(qty) => updateQuantity(product.id, qty)}
          onRemove={() => removeItem(product.id)}
        />
      </div>
    </Card>
  );
}
