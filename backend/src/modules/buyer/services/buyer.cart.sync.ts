import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../../db";
import { cart_items, carts, sellers_product } from "../../../db/schema";
import { quantityToHundredths } from "../../../utils/order-amount";
import type { BuyerCartSyncBody } from "../model/buyer.cart";
import { readBuyerCart } from "./buyer.cart.read";

export async function syncBuyerCart(buyerId: string, items: BuyerCartSyncBody["items"]) {
  if (!items.length) return readBuyerCart(buyerId);

  const productIds = Array.from(new Set(items.map((item) => item.productId)));
  await db.transaction(async (tx) => {
    let [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
    if (!cart) {
      [cart] = await tx.insert(carts).values({ buyerId }).onConflictDoNothing().returning({ id: carts.id });
      if (!cart) {
        [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
      }
    }
    if (!cart) return;

    const products = await tx
      .select({
        id: sellers_product.id,
        userId: sellers_product.userId,
        isActive: sellers_product.isActive,
        isMarketable: sellers_product.isMarketable,
        productQty: sellers_product.productQty,
        productPrice: sellers_product.productPrice,
      })
      .from(sellers_product)
      .where(inArray(sellers_product.id, productIds));
    const productById = new Map(products.map((p) => [p.id, p]));

    for (const item of items) {
      if (!quantityToHundredths(item.quantity)) continue;
      const product = productById.get(item.productId);
      if (!product || product.userId === buyerId || !product.isActive || !product.isMarketable || !product.productPrice) {
        continue;
      }
      const maxStock = Number(product.productQty ?? 0);
      if (maxStock <= 0) continue;

      const [existing] = await tx
        .select({ id: cart_items.id, quantity: cart_items.quantity })
        .from(cart_items)
        .where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, item.productId)))
        .limit(1);

      const mergedQty = Math.min(maxStock, Math.max(Number(existing?.quantity ?? 0), item.quantity));
      if (existing) {
        await tx.update(cart_items).set({ quantity: mergedQty.toFixed(2) }).where(eq(cart_items.id, existing.id));
      } else {
        await tx.insert(cart_items).values({
          cartId: cart.id,
          productId: item.productId,
          sellerId: product.userId,
          quantity: mergedQty.toFixed(2),
        });
      }
    }
  });

  return readBuyerCart(buyerId);
}
