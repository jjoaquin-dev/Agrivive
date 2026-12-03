import { and, asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { MAX_LISTING_MEDIA } from "../../../utils/listing-media";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";

export async function listSellerProductMedia(sellerId: string, productId: string) {
  await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
  });

  const [product] = await db
    .select({ id: sellers_product.id })
    .from(sellers_product)
    .where(and(eq(sellers_product.id, productId), eq(sellers_product.userId, sellerId)))
    .limit(1);
  if (!product) throw new OrderError(404, "Product not found");

  const rows = await db
    .select()
    .from(listing_media)
    .where(eq(listing_media.productId, productId))
    .orderBy(asc(listing_media.sortOrder), asc(listing_media.createdAt));

  const items = await Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      mediaType: row.mediaType as "image" | "video",
      contentType: row.contentType,
      sizeBytes: row.sizeBytes,
      sortOrder: row.sortOrder,
      displayUrl: await createPrivateDownloadUrl(row.objectKey, 3600).catch(() => null),
      createdAt: row.createdAt.toISOString(),
    })),
  );

  return {
    items,
    count: items.length,
    maxCount: MAX_LISTING_MEDIA,
  };
}
