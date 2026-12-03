import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { sellerMediaIdParams, sellerMediaUploadModel } from "../model/seller.media";
import { listSellerMedia } from "../services/seller.media.list";
import { uploadSellerMedia } from "../services/seller.media.upload";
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
