import { t } from "elysia";

/** Optional text about the produce. Empty text is saved as nothing. */
export const sellerProductAbout = {
  description: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
  storageTip: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
  bestFor: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
};

export const sellerProductId = t.Object({ id: t.String({ format: "uuid" }) });
export const sellerProductType = t.Union([
  t.Literal("Leafy Greens"),
  t.Literal("Root Vegetables"),
  t.Literal("Bulb Vegetables"),
  t.Literal("Stem Vegetables"),
  t.Literal("Flower Vegetables"),
  t.Literal("Fruit Vegetables"),
  t.Literal("Pod Vegetables"),
  t.Literal("Tuber Vegetables"),
  t.Literal("Seed Vegetables"),
]);
export const sellerProductScalingType = t.Union([
  t.Literal("sack"),
  t.Literal("kilo"),
  t.Literal("pile"),
]);
export const sellerProductUpdate = t.Object({
  catalogId: t.Optional(t.Nullable(t.String({ format: "uuid" }))),
  productName: t.Optional(t.String({ minLength: 2, maxLength: 80 })),
  productType: t.Optional(sellerProductType),
  imagUrl: t.Optional(t.String({ format: "uri" })),
  productPrice: t.Optional(t.Number({ minimum: 1, maximum: 99_999_999.99 })),
  priceReductionAmount: t.Optional(t.Number({ minimum: 0, maximum: 99_999_999.99 })),
  minimumPrice: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 99_999_999.99 }))),
  isMarketable: t.Optional(t.Boolean()),
  lowStockThreshold: t.Optional(t.Nullable(t.Number({ minimum: 0, maximum: 99_999_999.99 }))),
  ...sellerProductAbout,
}, { minProperties: 1, additionalProperties: false });
export const sellerProductRestock = t.Object({ quantity: t.Number({ minimum: .01, maximum: 99_999_999 }) });
export const sellerProductListQuery = t.Object({
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100, default: 20 })),
  cursor: t.Optional(t.String({ format: "uuid" })),
});
export type SellerProductUpdate = typeof sellerProductUpdate.static;
export type SellerProductRestock = typeof sellerProductRestock.static;
export type SellerProductListQuery = typeof sellerProductListQuery.static;
