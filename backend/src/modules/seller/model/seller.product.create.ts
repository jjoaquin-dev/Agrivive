import { t } from "elysia";
import { MAX_LISTING_MEDIA } from "../../../utils/listing-media";
import { sellerProductAbout, sellerProductScalingType, sellerProductType } from "./seller.product";
import { stagedListingMediaItem } from "./seller.product.media";

export const sellerProductCreate = t.Object({
  catalogId: t.Optional(t.Nullable(t.String({
    format: "uuid",
    error: "Choose a vegetable from the catalog",
  }))),
  productName: t.Optional(t.String({ minLength: 2, maxLength: 80 })),
  productType: t.Optional(sellerProductType),
  imagUrl: t.Optional(
    t.Nullable(
      t.String({
        format: "uri",
        error: "A valid image URL is required",
      }),
    ),
  ),
  media: t.Optional(t.Array(stagedListingMediaItem, { maxItems: MAX_LISTING_MEDIA })),
  productPrice: t.Numeric({
    minimum: 1,
    maximum: 99_999_999.99,
    error: "price must be between 1 and 99999999.99",
  }),
  priceReductionAmount: t.Optional(t.Number({ minimum: 0, maximum: 99_999_999.99 })),
  minimumPrice: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 99_999_999.99 }))),
  productQty: t.Numeric({
    minimum: 0.01,
    maximum: 99_999_999,
    error: "quantity must be between 0.01 and 99999999",
  }),
  scalingType: sellerProductScalingType,
  isMarketable: t.Boolean(),
  lowStockThreshold: t.Optional(t.Nullable(t.Number({ minimum: 0, maximum: 99_999_999.99 }))),
  ...sellerProductAbout,
});

export type SellerProductCreate = typeof sellerProductCreate.static;
