import { t } from "elysia";

export const MAX_PRODUCT_REVIEW_PHOTOS = 5;
export const MAX_PRODUCT_REVIEW_PHOTO_BYTES = 5 * 1024 * 1024;

const stars = t.Integer({ minimum: 1, maximum: 5 });

export const buyerProductReviewParams = t.Object({
  id: t.String({ format: "uuid" }),
});

export const buyerProductReviewIdParams = t.Object({
  reviewId: t.String({ format: "uuid" }),
});

export const buyerProductReviewPhotoParams = t.Object({
  reviewId: t.String({ format: "uuid" }),
  photoId: t.String({ format: "uuid" }),
});

export const buyerSellerReviewBody = t.Object({
  serviceRating: stars,
  review: t.Optional(t.String({ maxLength: 2000 })),
});
export type BuyerSellerReviewBody = typeof buyerSellerReviewBody.static;

export const buyerSellerReviewEditBody = t.Object({
  serviceRating: t.Optional(stars),
  review: t.Optional(t.String({ maxLength: 2000 })),
});
export type BuyerSellerReviewEditBody = typeof buyerSellerReviewEditBody.static;

export const buyerProductReviewBody = t.Object({
  orderId: t.Optional(t.String({ format: "uuid" })),
  orderItemId: t.Optional(t.String({ format: "uuid" })),
  rating: stars,
  review: t.Optional(t.String({ maxLength: 2000 })),
});
export type BuyerProductReviewBody = typeof buyerProductReviewBody.static;

export const buyerProductReviewEditBody = t.Object({
  rating: t.Optional(stars),
  review: t.Optional(t.String({ maxLength: 2000 })),
});
export type BuyerProductReviewEditBody = typeof buyerProductReviewEditBody.static;

export const buyerProductReviewPhotoBody = t.Object({
  file: t.File({ maxSize: MAX_PRODUCT_REVIEW_PHOTO_BYTES }),
});
