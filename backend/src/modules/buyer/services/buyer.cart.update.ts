import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { cart_items, carts, sellers_product } from "../../../db/schema";
import { quantityToHundredths } from "../../../utils/order-amount";
import { OrderError } from "../../../utils/order-types";
import { readBuyerCart } from "./buyer.cart.read";

export async function updateBuyerCartItem(buyerId: string, productId: string, quantity: number) {
  if (quantity <= 0) {
    const [cart] = await db.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
    if (cart) {
      await db.delete(cart_items).where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, productId)));
    }
    return readBuyerCart(buyerId);
  }

  if (quantityToHundredths(quantity) === null) {
    throw new OrderError(400, "Enter a valid quantity with at most two decimal places.");
  }

  const [cart] = await db.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
  if (!cart) throw new OrderError(404, "Cart item not found");

  const [product] = await db
    .select({ productQty: sellers_product.productQty, isActive: sellers_product.isActive, isMarketable: sellers_product.isMarketable })
    .from(sellers_product)
    .where(eq(sellers_product.id, productId))
    .limit(1);

  if (!product || !product.isActive || !product.isMarketable) {
    await db.delete(cart_items).where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, productId)));
    return readBuyerCart(buyerId);
  }

  const maxStock = Number(product.productQty ?? 0);
  if (maxStock <= 0) {
    await db.delete(cart_items).where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, productId)));
    return readBuyerCart(buyerId);
  }

  const capped = Math.min(maxStock, quantity).toFixed(2);
  const [updated] = await db
    .update(cart_items)
    .set({ quantity: capped })
    .where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, productId)))
    .returning({ id: cart_items.id });

  if (!updated) throw new OrderError(404, "Cart item not found");
  return readBuyerCart(buyerId);
}
