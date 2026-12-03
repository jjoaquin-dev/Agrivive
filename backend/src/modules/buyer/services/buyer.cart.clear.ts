import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { cart_items, carts } from "../../../db/schema";

export async function clearBuyerCart(buyerId: string) {
  const [cart] = await db.select({ id: carts.id }).from(carts).where(eq(carts.buyerId, buyerId)).limit(1);
  if (cart) {
    await db.delete(cart_items).where(eq(cart_items.cartId, cart.id));
  }
  return { items: [] };
}
