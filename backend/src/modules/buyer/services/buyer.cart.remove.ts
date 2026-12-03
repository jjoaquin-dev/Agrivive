import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { cart_items, carts } from "../../../db/schema";
import { readBuyerCart } from "./buyer.cart.read";

export async function removeBuyerCartItem(buyerId: string, productId: string) {
  const [cart] = await db.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
  if (cart) {
    await db
      .delete(cart_items)
      .where(and(eq(cart_items.cartId, cart.id), eq(cart_items.productId, productId)));
  }
  return readBuyerCart(buyerId);
}
