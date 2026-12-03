import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  buyerCartAddBody,
  buyerCartItemParams,
  buyerCartSyncBody,
  buyerCartUpdateBody,
} from "../model/buyer.cart";
import { readBuyerCart } from "../services/buyer.cart.read";
import { addBuyerCartItem } from "../services/buyer.cart.add";
import { updateBuyerCartItem } from "../services/buyer.cart.update";
import { removeBuyerCartItem } from "../services/buyer.cart.remove";
import { clearBuyerCart } from "../services/buyer.cart.clear";
import { syncBuyerCart } from "../services/buyer.cart.sync";

function cartFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const buyerCartRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/cart",
    async ({ session, status }) => {
      try {
        return await readBuyerCart(session.userId);
      } catch (error) {
        return cartFailure(error, status, "Failed to load cart");
      }
    },
    { role: ["buyer"] },
  )
  .post(
    "/cart/items",
    async ({ session, body, status }) => {
      try {
        return await addBuyerCartItem(session.userId, body.productId, body.quantity);
      } catch (error) {
        return cartFailure(error, status, "Failed to add item to cart");
      }
    },
    { role: ["buyer"], body: buyerCartAddBody },
  )
  .patch(
    "/cart/items/:productId",
    async ({ session, params, body, status }) => {
      try {
        return await updateBuyerCartItem(session.userId, params.productId, body.quantity);
      } catch (error) {
        return cartFailure(error, status, "Failed to update cart item");
      }
    },
    { role: ["buyer"], params: buyerCartItemParams, body: buyerCartUpdateBody },
  )
  .delete(
    "/cart/items/:productId",
    async ({ session, params, status }) => {
      try {
        return await removeBuyerCartItem(session.userId, params.productId);
      } catch (error) {
        return cartFailure(error, status, "Failed to remove cart item");
      }
    },
    { role: ["buyer"], params: buyerCartItemParams },
  )
  .post(
    "/cart/sync",
    async ({ session, body, status }) => {
      try {
        return await syncBuyerCart(session.userId, body.items);
      } catch (error) {
        return cartFailure(error, status, "Failed to sync cart");
      }
    },
    { role: ["buyer"], body: buyerCartSyncBody },
  )
  .delete(
    "/cart",
    async ({ session, status }) => {
      try {
        return await clearBuyerCart(session.userId);
      } catch (error) {
        return cartFailure(error, status, "Failed to clear cart");
      }
    },
    { role: ["buyer"] },
  );
