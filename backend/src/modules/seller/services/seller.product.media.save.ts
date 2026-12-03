import { and, count, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import { MAX_LISTING_MEDIA } from "../../../utils/listing-media";
import type { SafeMediaKind } from "../../../utils/media-safety";
import { OrderError } from "../../../utils/order-types";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { requireVerifiedSeller } from "../../../utils/seller-access";

export async function saveSellerProductMediaRecord(params: {
  sellerId: string;
  productId: string;
  key: string;
  mediaType: SafeMediaKind;
  contentType: string;
  sizeBytes: number;
}) {
  try {
    const result = await db.transaction(async (tx) => {
      await requireVerifiedSeller(tx, params.sellerId);
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${params.productId}), 5)`);
      const [product] = await tx
        .select({ id: sellers_product.id })
        .from(sellers_product)
        .where(and(eq(sellers_product.id, params.productId), eq(sellers_product.userId, params.sellerId)))
        .limit(1);
      if (!product) throw new OrderError(404, "Product not found");

      const [current] = await tx
        .select({ total: count() })
        .from(listing_media)
        .where(eq(listing_media.productId, params.productId));
      const existingCount = Number(current?.total ?? 0);
      if (existingCount >= MAX_LISTING_MEDIA) {
        throw new OrderError(422, `You can upload at most ${MAX_LISTING_MEDIA} listing photos and videos combined.`);
      }

      const [created] = await tx
        .insert(listing_media)
        .values({
          productId: params.productId,
          sellerId: params.sellerId,
          mediaType: params.mediaType,
          objectKey: params.key,
          contentType: params.contentType,
          sizeBytes: params.sizeBytes,
          sortOrder: existingCount,
        })
        .returning();
      if (!created) throw new Error("Failed to save listing media");
      return { created, totalCount: existingCount + 1 };
    });

    const displayUrl = await createPrivateDownloadUrl(result.created.objectKey, 3600).catch(() => null);
    return {
      item: {
        id: result.created.id,
        mediaType: result.created.mediaType as "image" | "video",
        contentType: result.created.contentType,
        sizeBytes: result.created.sizeBytes,
        sortOrder: result.created.sortOrder,
        displayUrl,
        createdAt: result.created.createdAt.toISOString(),
      },
      count: result.totalCount,
      maxCount: MAX_LISTING_MEDIA,
    };
  } catch (error) {
    await deleteFromS3(params.key).catch(() => {});
    throw error;
  }
}
