import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  sellerMediaCompleteModel,
  sellerMediaIdParams,
  sellerMediaPresignModel,
  sellerMediaUploadModel,
} from "../model/seller.media";
import { listSellerMedia } from "../services/seller.media.list";
import { uploadSellerMedia } from "../services/seller.media.upload";
import { presignSellerMedia } from "../services/seller.media.presign";
import { completeSellerMedia } from "../services/seller.media.complete";
import { deleteSellerMedia } from "../services/seller.media.delete";

function mediaFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const sellerMediaRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/media",
    async ({ session, status }) => {
      try {
        return await listSellerMedia(session.userId);
      } catch (error) {
        return mediaFailure(error, status, "Failed to load stall media");
      }
    },
    { role: ["seller", "buyer"] },
  )
  .post(
    "/media",
    async ({ session, body, status }) => {
      try {
        return status(201, await uploadSellerMedia(session.userId, body.file));
      } catch (error) {
        return mediaFailure(error, status, "Failed to upload stall media");
      }
    },
    { role: ["seller", "buyer"], body: sellerMediaUploadModel },
  )
  .post(
    "/media/presign",
    async ({ session, body, status }) => {
      try {
        return await presignSellerMedia(session.userId, body);
      } catch (error) {
        return mediaFailure(error, status, "Failed to prepare stall upload");
      }
    },
    { role: ["seller", "buyer"], body: sellerMediaPresignModel },
  )
  .post(
    "/media/complete",
    async ({ session, body, status }) => {
      try {
        return status(201, await completeSellerMedia(session.userId, body));
      } catch (error) {
        return mediaFailure(error, status, "Failed to save stall media");
      }
    },
    { role: ["seller", "buyer"], body: sellerMediaCompleteModel },
  )
  .delete(
    "/media/:id",
    async ({ session, params, status }) => {
      try {
        return await deleteSellerMedia(session.userId, params.id);
      } catch (error) {
        return mediaFailure(error, status, "Failed to delete stall media");
      }
    },
    { role: ["seller", "buyer"], params: sellerMediaIdParams },
  );
