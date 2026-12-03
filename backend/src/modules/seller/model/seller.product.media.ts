import { t } from "elysia";
import { MAX_LISTING_MEDIA, MAX_LISTING_VIDEO_BYTES } from "../../../utils/listing-media";

export const sellerProductMediaUploadModel = t.Object({
  file: t.File({ maxSize: MAX_LISTING_VIDEO_BYTES }),
});

export const sellerProductMediaParams = t.Object({
  id: t.String({ format: "uuid" }),
});

export const sellerProductMediaItemParams = t.Object({
  id: t.String({ format: "uuid" }),
  mediaId: t.String({ format: "uuid" }),
});

export const sellerProductMediaReorderModel = t.Object({
  mediaIds: t.Array(t.String({ format: "uuid" }), { minItems: 1, maxItems: MAX_LISTING_MEDIA }),
});

export const stagedListingMediaItem = t.Object({
  objectKey: t.String({ minLength: 10, maxLength: 500 }),
  mediaType: t.Union([t.Literal("image"), t.Literal("video")]),
  contentType: t.String({ minLength: 3, maxLength: 120 }),
  sizeBytes: t.Integer({ minimum: 1, maximum: MAX_LISTING_VIDEO_BYTES }),
});

export type StagedListingMediaItem = typeof stagedListingMediaItem.static;

export const sellerProductMediaPresignModel = t.Object({
  contentType: t.String({ minLength: 3, maxLength: 120 }),
  fileName: t.Optional(t.String({ maxLength: 255 })),
  sizeBytes: t.Integer({ minimum: 1, maximum: MAX_LISTING_VIDEO_BYTES }),
});

export const sellerProductMediaCompleteModel = t.Object({
  objectKey: t.String({ minLength: 10, maxLength: 500 }),
  contentType: t.Optional(t.String({ minLength: 3, maxLength: 120 })),
});

export type SellerProductMediaPresignInput = typeof sellerProductMediaPresignModel.static;
export type SellerProductMediaCompleteInput = typeof sellerProductMediaCompleteModel.static;
