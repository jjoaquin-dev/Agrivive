import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { buyerReviewParams } from "../model/buyer.order.review";
import {
  buyerProductReviewBody,
  buyerProductReviewEditBody,
  buyerProductReviewIdParams,
  buyerProductReviewParams,
  buyerProductReviewPhotoBody,
  buyerProductReviewPhotoParams,
  buyerSellerReviewBody,
  buyerSellerReviewEditBody,
} from "../model/buyer.product.review";
import { createBuyerSellerReview } from "../services/buyer.seller-review.create";
import { editBuyerSellerReview } from "../services/buyer.seller-review.edit";
import { listBuyerOrderItemReviews } from "../services/buyer.order.item-reviews.list";
import { readBuyerProductReviewEligibility } from "../services/buyer.product.review.eligibility";
import { createBuyerProductReview } from "../services/buyer.product.review.create";
import { editBuyerProductReview } from "../services/buyer.product.review.edit";
import { addBuyerProductReviewPhoto } from "../services/buyer.product.review.photo.add";
import { deleteBuyerProductReviewPhoto } from "../services/buyer.product.review.photo.delete";

function reviewFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const buyerProductReviewRoute = new Elysia()
  .use(sessionAuth)
  .post(
    "/orders/:id/seller-review",
    async ({ session, params, body, status }) => {
      try {
        return status(201, await createBuyerSellerReview(session.userId, params.id, body));
      } catch (error) {
        return reviewFailure(error, status, "Failed to submit seller review");
      }
    },
    { role: ["buyer"], params: buyerReviewParams, body: buyerSellerReviewBody },
  )
  .patch(
    "/orders/:id/seller-review",
    async ({ session, params, body, status }) => {
      try {
        return await editBuyerSellerReview(session.userId, params.id, body);
      } catch (error) {
        return reviewFailure(error, status, "Failed to update seller review");
      }
    },
    { role: ["buyer"], params: buyerReviewParams, body: buyerSellerReviewEditBody },
  )
  .get(
    "/orders/:id/item-reviews",
    async ({ session, params, status }) => {
      try {
        return await listBuyerOrderItemReviews(session.userId, params.id);
      } catch (error) {
        return reviewFailure(error, status, "Failed to load item reviews");
      }
    },
    { role: ["buyer"], params: buyerReviewParams },
  )
  .get(
    "/products/:id/review-eligibility",
    async ({ session, params, status }) => {
      try {
        return await readBuyerProductReviewEligibility(session.userId, params.id);
      } catch (error) {
        return reviewFailure(error, status, "Failed to check review eligibility");
      }
    },
    { role: ["buyer"], params: buyerProductReviewParams },
  )
  .post(
    "/products/:id/reviews",
    async ({ session, params, body, status }) => {
      try {
        return status(201, await createBuyerProductReview(session.userId, params.id, body));
      } catch (error) {
        return reviewFailure(error, status, "Failed to submit product review");
      }
    },
    { role: ["buyer"], params: buyerProductReviewParams, body: buyerProductReviewBody },
  )
  .patch(
    "/product-reviews/:reviewId",
    async ({ session, params, body, status }) => {
      try {
        return await editBuyerProductReview(session.userId, params.reviewId, body);
      } catch (error) {
        return reviewFailure(error, status, "Failed to update product review");
      }
    },
    { role: ["buyer"], params: buyerProductReviewIdParams, body: buyerProductReviewEditBody },
  )
  .post(
    "/product-reviews/:reviewId/photos",
    async ({ session, params, body, status }) => {
      try {
        return await addBuyerProductReviewPhoto(session.userId, params.reviewId, body.file);
      } catch (error) {
        return reviewFailure(error, status, "Failed to upload review photo");
      }
    },
    { role: ["buyer"], params: buyerProductReviewIdParams, body: buyerProductReviewPhotoBody },
  )
  .delete(
    "/product-reviews/:reviewId/photos/:photoId",
    async ({ session, params, status }) => {
      try {
        return await deleteBuyerProductReviewPhoto(session.userId, params.reviewId, params.photoId);
      } catch (error) {
        return reviewFailure(error, status, "Failed to remove review photo");
      }
    },
    { role: ["buyer"], params: buyerProductReviewPhotoParams },
  );
