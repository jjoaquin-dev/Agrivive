import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  sellerProductMediaCompleteModel,
  sellerProductMediaItemParams,
  sellerProductMediaParams,
  sellerProductMediaPresignModel,
  sellerProductMediaReorderModel,
  sellerProductMediaUploadModel,
} from "../model/seller.product.media";
import { stageSellerProductMedia } from "../services/seller.product.media.stage";
import { listSellerProductMedia } from "../services/seller.product.media.list";
import { uploadSellerProductMedia } from "../services/seller.product.media.upload";
import { presignSellerProductMedia } from "../services/seller.product.media.presign";
import { completeSellerProductMedia } from "../services/seller.product.media.complete";
import { reorderSellerProductMedia } from "../services/seller.product.media.reorder";
import { deleteSellerProductMedia } from "../services/seller.product.media.delete";

function mediaFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const sellerProductMediaRoute = new Elysia()
  .use(sessionAuth)
  .post(
    "/product-media",
    async ({ session, body, status }) => {
      try {
        return status(201, await stageSellerProductMedia(session.userId, body.file));
      } catch (error) {
        return mediaFailure(error, status, "Failed to upload product media");
      }
    },
    { role: ["seller"], body: sellerProductMediaUploadModel },
  )
  .post(
    "/product-media/presign",
    async ({ session, body, status }) => {
      try {
        return await presignSellerProductMedia(session.userId, body);
      } catch (error) {
        return mediaFailure(error, status, "Failed to prepare product media upload");
      }
    },
    { role: ["seller"], body: sellerProductMediaPresignModel },
  )
  .post(
    "/product-media/complete",
    async ({ session, body, status }) => {
      try {
        return status(201, await completeSellerProductMedia(session.userId, body));
      } catch (error) {
        return mediaFailure(error, status, "Failed to save product media");
      }
    },
    { role: ["seller"], body: sellerProductMediaCompleteModel },
  )
  .get(
    "/products/:id/media",
    async ({ session, params, status }) => {
      try {
        return await listSellerProductMedia(session.userId, params.id);
      } catch (error) {
        return mediaFailure(error, status, "Failed to load listing media");
      }
    },
    { role: ["seller"], params: sellerProductMediaParams },
  )
  .post(
    "/products/:id/media",
    async ({ session, params, body, status }) => {
      try {
        return status(201, await uploadSellerProductMedia(session.userId, params.id, body.file));
      } catch (error) {
        return mediaFailure(error, status, "Failed to upload listing media");
      }
    },
    { role: ["seller"], params: sellerProductMediaParams, body: sellerProductMediaUploadModel },
  )
  .post(
    "/products/:id/media/presign",
    async ({ session, params, body, status }) => {
      try {
        return await presignSellerProductMedia(session.userId, body, params.id);
      } catch (error) {
        return mediaFailure(error, status, "Failed to prepare listing media upload");
      }
    },
    { role: ["seller"], params: sellerProductMediaParams, body: sellerProductMediaPresignModel },
  )
  .post(
    "/products/:id/media/complete",
    async ({ session, params, body, status }) => {
      try {
        return status(201, await completeSellerProductMedia(session.userId, body, params.id));
      } catch (error) {
        return mediaFailure(error, status, "Failed to save listing media");
      }
    },
    { role: ["seller"], params: sellerProductMediaParams, body: sellerProductMediaCompleteModel },
  )
  .patch(
    "/products/:id/media/reorder",
    async ({ session, params, body, status }) => {
      try {
        return await reorderSellerProductMedia(session.userId, params.id, body.mediaIds);
      } catch (error) {
        return mediaFailure(error, status, "Failed to reorder listing media");
      }
    },
    { role: ["seller"], params: sellerProductMediaParams, body: sellerProductMediaReorderModel },
  )
  .delete(
    "/products/:id/media/:mediaId",
    async ({ session, params, status }) => {
      try {
        return await deleteSellerProductMedia(session.userId, params.id, params.mediaId);
      } catch (error) {
        return mediaFailure(error, status, "Failed to delete listing media");
      }
    },
    { role: ["seller"], params: sellerProductMediaItemParams },
  );
