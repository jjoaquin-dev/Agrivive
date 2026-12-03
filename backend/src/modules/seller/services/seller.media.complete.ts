import { verifyPrivateUploadedMedia } from "../../../utils/s3/private-presign";
import {
  MAX_SELLER_IMAGE_BYTES,
  MAX_SELLER_VIDEO_BYTES,
  type SellerMediaCompleteInput,
} from "../model/seller.media";
import { saveSellerMediaRecord } from "./seller.media.save";

export async function completeSellerMedia(sellerId: string, input: SellerMediaCompleteInput) {
  const verified = await verifyPrivateUploadedMedia({
    key: input.objectKey,
    expectedPrefix: `seller-media/${sellerId}/`,
    mimeType: input.contentType,
    maxImageBytes: MAX_SELLER_IMAGE_BYTES,
    maxVideoBytes: MAX_SELLER_VIDEO_BYTES,
  });

  return saveSellerMediaRecord({
    sellerId,
    key: verified.objectKey,
    mediaType: verified.detected.mediaType,
    contentType: verified.detected.contentType,
    sizeBytes: verified.sizeBytes,
  });
}
