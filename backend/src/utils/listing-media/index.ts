import { asc, inArray } from "drizzle-orm";
import { db } from "../../db";
import { listing_media } from "../../db/schema";
import { createPrivateDownloadUrl } from "../s3/private-download";
import { getProductImageDisplayUrl } from "../product-image";

export const MAX_LISTING_MEDIA = 9;
export const MAX_LISTING_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_LISTING_VIDEO_BYTES = 50 * 1024 * 1024;

export type ListingMediaView = {
  id: string;
  mediaType: "image" | "video";
  contentType: string;
  sizeBytes: number;
  sortOrder: number;
  displayUrl: string | null;
  createdAt: string;
};

export async function readListingMediaMap(
  productIds: string[],
): Promise<Map<string, ListingMediaView[]>> {
  const byProduct = new Map<string, ListingMediaView[]>();
  if (!productIds.length) return byProduct;

  const rows = await db
    .select()
    .from(listing_media)
    .where(inArray(listing_media.productId, productIds))
    .orderBy(asc(listing_media.sortOrder), asc(listing_media.createdAt));

  const signedUrls = await Promise.all(
    rows.map((row) => createPrivateDownloadUrl(row.objectKey, 3600).catch(() => null)),
  );

  rows.forEach((row, index) => {
    const list = byProduct.get(row.productId) ?? [];
    list.push({
      id: row.id,
      mediaType: row.mediaType as "image" | "video",
      contentType: row.contentType,
      sizeBytes: row.sizeBytes,
      sortOrder: row.sortOrder,
      displayUrl: signedUrls[index] ?? null,
      createdAt: row.createdAt.toISOString(),
    });
    byProduct.set(row.productId, list);
  });

  return byProduct;
}

export async function resolvePrimaryListingImage(
  media: ListingMediaView[],
  legacyImageUrl: string | null | undefined,
  sellerId: string,
): Promise<string | null> {
  const legacyUrl = await getProductImageDisplayUrl(legacyImageUrl ?? null, sellerId);
  if (legacyUrl) return legacyUrl;
  const firstImage = media.find((item) => item.mediaType === "image" && item.displayUrl);
  return firstImage?.displayUrl ?? null;
}
