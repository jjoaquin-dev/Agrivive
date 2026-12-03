import { count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { seller_media } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { createPrivatePresignedUpload, resolvePresignMediaTarget } from "../../../utils/s3/private-presign";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import {
  MAX_SELLER_IMAGE_BYTES,
  MAX_SELLER_MEDIA,
  MAX_SELLER_VIDEO_BYTES,
  type SellerMediaPresignInput,
} from "../model/seller.media";

export async function presignSellerMedia(sellerId: string, input: SellerMediaPresignInput) {
  await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId, false);
  });

  const [preCount] = await db
    .select({ total: count() })
    .from(seller_media)
    .where(eq(seller_media.sellerId, sellerId));
  if (Number(preCount?.total ?? 0) >= MAX_SELLER_MEDIA) {
    throw new OrderError(422, `You can upload at most ${MAX_SELLER_MEDIA} stall photos and videos combined.`);
  }

  const target = resolvePresignMediaTarget({
    contentType: input.contentType,
    fileName: input.fileName,
    sizeBytes: input.sizeBytes,
    maxImageBytes: MAX_SELLER_IMAGE_BYTES,
    maxVideoBytes: MAX_SELLER_VIDEO_BYTES,
  });

  const key = `seller-media/${sellerId}/${crypto.randomUUID()}.${target.ext}`;
  return createPrivatePresignedUpload({ key, contentType: target.contentType });
}
