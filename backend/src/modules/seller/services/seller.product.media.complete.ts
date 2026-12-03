import { db } from "../../../db";
import { MAX_LISTING_IMAGE_BYTES, MAX_LISTING_VIDEO_BYTES } from "../../../utils/listing-media";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { verifyPrivateUploadedMedia } from "../../../utils/s3/private-presign";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import type { SellerProductMediaCompleteInput } from "../model/seller.product.media";
import { saveSellerProductMediaRecord } from "./seller.product.media.save";

export async function completeSellerProductMedia(
  sellerId: string,
  input: SellerProductMediaCompleteInput,
  productId?: string,
) {
  await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
  });

  const verified = await verifyPrivateUploadedMedia({
    key: input.objectKey,
    expectedPrefix: `listing-media/${sellerId}/`,
    mimeType: input.contentType,
    maxImageBytes: MAX_LISTING_IMAGE_BYTES,
    maxVideoBytes: MAX_LISTING_VIDEO_BYTES,
  });

  if (!productId) {
    const displayUrl = await createPrivateDownloadUrl(verified.objectKey, 3600).catch(() => null);
    return {
      objectKey: verified.objectKey,
      mediaType: verified.detected.mediaType,
      contentType: verified.detected.contentType,
      sizeBytes: verified.sizeBytes,
      displayUrl,
    };
  }

  return saveSellerProductMediaRecord({
    sellerId,
    productId,
    key: verified.objectKey,
    mediaType: verified.detected.mediaType,
    contentType: verified.detected.contentType,
    sizeBytes: verified.sizeBytes,
  });
}
