import { asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { seller_media } from "../../../db/schema";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { MAX_SELLER_MEDIA } from "../model/seller.media";

export async function listSellerMedia(sellerId: string) {
  const rows = await db
    .select()
    .from(seller_media)
    .where(eq(seller_media.sellerId, sellerId))
    .orderBy(asc(seller_media.sortOrder), asc(seller_media.createdAt));

  const items = await Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      mediaType: row.mediaType as "image" | "video",
      contentType: row.contentType,
      sizeBytes: row.sizeBytes,
      sortOrder: row.sortOrder,
      displayUrl: await createPrivateDownloadUrl(row.objectKey, 3600).catch(() => null),
      createdAt: row.createdAt,
    })),
  );

  return {
    items,
    count: items.length,
    maxCount: MAX_SELLER_MEDIA,
  };
}
