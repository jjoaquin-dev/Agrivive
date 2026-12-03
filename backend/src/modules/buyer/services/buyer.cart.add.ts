import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { cart_items, carts, sellers_product } from "../../../db/schema";
import { quantityToHundredths } from "../../../utils/order-amount";
import { OrderError } from "../../../utils/order-types";
import { blockSelfOrder } from "../../../utils/trust/self-order";
import { readBuyerCart } from "./buyer.cart.read";

export async function addBuyerCartItem(buyerId: string, productId: string, quantity: number) {
  const added = quantityToHundredths(quantity);
  if (!added || added <= 0n) {
    throw new OrderError(400, "Enter a valid quantity with at most two decimal places.");
  }
  await blockSelfOrder(buyerId, [productId]);

  await db.transaction(async (tx) => {
    const [product] = await tx
      .select({
        id: sellers_product.id,
        userId: sellers_product.userId,
        isActive: sellers_product.isActive,
        isMarketable: sellers_product.isMarketable,
        productQty: sellers_product.productQty,
        productPrice: sellers_product.productPrice,
      })
      .from(sellers_product)
      .where(eq(sellers_product.id, productId))
      .limit(1);

    if (!product || !product.isActive || !product.isMarketable || !product.productPrice) {
      throw new OrderError(404, "Product is not available for cart");
    }
    const maxStock = Number(product.productQty ?? 0);
    if (maxStock <= 0) {
      throw new OrderError(409, "This product is currently sold out.");
    }

    let [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
    if (!cart) {
      [cart] = await tx.insert(carts).values({ buyerId }).onConflictDoNothing().returning({ id: carts.id });
      if (!cart) {
        [cart] = await tx.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
      }
    }
    if (!cart) throw new Error("Could not initialize cart");

    const [existing] = await tx
      .select({ id: cart_items.id, quantity: cart_items.quantity })
      .from(cart_items)
      .where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, productId)))
      .limit(1);

    const nextQty = Math.min(maxStock, Number(existing?.quantity ?? 0) + quantity);
    const formatted = nextQty.toFixed(2);
    if (existing) {
      await tx.update(cart_items).set({ quantity: formatted }).where(eq(cart_items.id, existing.id));
    } else {
      await tx.insert(cart_items).values({
        cartId: cart.id,
        productId,
        sellerId: product.userId,
        quantity: formatted,
      });
    }
  });

  return readBuyerCart(buyerId);
}
