import { t } from "elysia";

export const buyerCartItemParams = t.Object({
  productId: t.String({ format: "uuid" }),
});

export const buyerCartAddBody = t.Object({
  productId: t.String({ format: "uuid" }),
  quantity: t.Number({ minimum: 0.01, maximum: 99_999_999 }),
});

export const buyerCartUpdateBody = t.Object({
  quantity: t.Number({ minimum: 0, maximum: 99_999_999 }),
});

export const buyerCartSyncBody = t.Object({
  items: t.Array(buyerCartAddBody, { maxItems: 100 }),
});

export type BuyerCartAddBody = typeof buyerCartAddBody.static;
export type BuyerCartUpdateBody = typeof buyerCartUpdateBody.static;
export type BuyerCartSyncBody = typeof buyerCartSyncBody.static;
