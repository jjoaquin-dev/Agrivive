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
