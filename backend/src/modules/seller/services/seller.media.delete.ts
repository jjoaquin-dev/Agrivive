import { and, count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { seller_media } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import { MAX_SELLER_MEDIA } from "../model/seller.media";

export async function deleteSellerMedia(sellerId: string, mediaId: string) {
  const result = await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId, false);
    const [deleted] = await tx
      .delete(seller_media)
      .where(and(eq(seller_media.id, mediaId), eq(seller_media.sellerId, sellerId)))
      .returning({ id: seller_media.id, objectKey: seller_media.objectKey });

    if (!deleted) {
      throw new OrderError(404, "Stall media item not found.");
    }

    const [remaining] = await tx
      .select({ total: count() })
      .from(seller_media)
      .where(eq(seller_media.sellerId, sellerId));

    return {
      deletedId: deleted.id,
      objectKey: deleted.objectKey,
      count: Number(remaining?.total ?? 0),
    };
  });

  await deleteFromS3(result.objectKey).catch((err) => {
    console.warn("Failed to remove stall media object from S3", err);
  });

  return {
    deletedId: result.deletedId,
    count: result.count,
    maxCount: MAX_SELLER_MEDIA,
  };
}
