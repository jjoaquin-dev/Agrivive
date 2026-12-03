import { count, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { seller_media } from "../../../db/schema";
import type { SafeMediaKind } from "../../../utils/media-safety";
import { OrderError } from "../../../utils/order-types";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { MAX_SELLER_MEDIA } from "../model/seller.media";

export async function saveSellerMediaRecord(params: {
  sellerId: string;
  key: string;
  mediaType: SafeMediaKind;
  contentType: string;
  sizeBytes: number;
}) {
  try {
    const result = await db.transaction(async (tx) => {
      await requireVerifiedSeller(tx, params.sellerId, false);
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${params.sellerId}), 4)`);
      const [current] = await tx
        .select({ total: count() })
        .from(seller_media)
        .where(eq(seller_media.sellerId, params.sellerId));
      const existingCount = Number(current?.total ?? 0);
      if (existingCount >= MAX_SELLER_MEDIA) {
        throw new OrderError(422, `You can upload at most ${MAX_SELLER_MEDIA} stall photos and videos combined.`);
      }

      const [created] = await tx
        .insert(seller_media)
        .values({
          sellerId: params.sellerId,
          mediaType: params.mediaType,
          objectKey: params.key,
          contentType: params.contentType,
          sizeBytes: params.sizeBytes,
          sortOrder: existingCount,
        })
        .returning();

      if (!created) throw new Error("Failed to save stall media");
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
        createdAt: result.created.createdAt,
      },
      count: result.totalCount,
      maxCount: MAX_SELLER_MEDIA,
    };
  } catch (error) {
    await deleteFromS3(params.key).catch(() => {});
    throw error;
  }
}
