import { and, count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import { MAX_LISTING_IMAGE_BYTES, MAX_LISTING_MEDIA, MAX_LISTING_VIDEO_BYTES } from "../../../utils/listing-media";
import { OrderError } from "../../../utils/order-types";
import { createPrivatePresignedUpload, resolvePresignMediaTarget } from "../../../utils/s3/private-presign";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import type { SellerProductMediaPresignInput } from "../model/seller.product.media";

export async function presignSellerProductMedia(
  sellerId: string,
  input: SellerProductMediaPresignInput,
  productId?: string,
) {
  await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
    if (!productId) return;
    const [owned] = await tx
      .select({ id: sellers_product.id })
      .from(sellers_product)
      .where(and(eq(sellers_product.id, productId), eq(sellers_product.userId, sellerId)))
      .limit(1);
    if (!owned) throw new OrderError(404, "Product not found");
  });

  if (productId) {
    const [preCount] = await db
      .select({ total: count() })
      .from(listing_media)
      .where(eq(listing_media.productId, productId));
    if (Number(preCount?.total ?? 0) >= MAX_LISTING_MEDIA) {
      throw new OrderError(422, `You can upload at most ${MAX_LISTING_MEDIA} listing photos and videos combined.`);
    }
  }

  const target = resolvePresignMediaTarget({
    contentType: input.contentType,
    fileName: input.fileName,
    sizeBytes: input.sizeBytes,
    maxImageBytes: MAX_LISTING_IMAGE_BYTES,
    maxVideoBytes: MAX_LISTING_VIDEO_BYTES,
  });

  const key = `listing-media/${sellerId}/${crypto.randomUUID()}.${target.ext}`;
  return createPrivatePresignedUpload({ key, contentType: target.contentType });
}
