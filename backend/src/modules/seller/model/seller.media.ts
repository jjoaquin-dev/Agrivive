import { t } from "elysia";

export const MAX_SELLER_MEDIA = 9;
export const MAX_SELLER_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_SELLER_VIDEO_BYTES = 50 * 1024 * 1024;

export const sellerMediaUploadModel = t.Object({
  file: t.File({
    maxSize: MAX_SELLER_VIDEO_BYTES,
  }),
});

export const sellerMediaIdParams = t.Object({
  id: t.String({ format: "uuid" }),
});

export const sellerMediaPresignModel = t.Object({
  contentType: t.String({ minLength: 3, maxLength: 120 }),
  fileName: t.Optional(t.String({ maxLength: 255 })),
  sizeBytes: t.Integer({ minimum: 1, maximum: MAX_SELLER_VIDEO_BYTES }),
});

export const sellerMediaCompleteModel = t.Object({
  objectKey: t.String({ minLength: 10, maxLength: 500 }),
  contentType: t.Optional(t.String({ minLength: 3, maxLength: 120 })),
});

export type SellerMediaPresignInput = typeof sellerMediaPresignModel.static;
export type SellerMediaCompleteInput = typeof sellerMediaCompleteModel.static;
