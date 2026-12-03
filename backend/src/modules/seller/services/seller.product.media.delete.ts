import { and, count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { deleteFromS3 } from "../../../utils/s3/delete-object";
import { MAX_LISTING_MEDIA } from "../../../utils/listing-media";

export async function deleteSellerProductMedia(
  sellerId: string,
  productId: string,
  mediaId: string,
) {
  const result = await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
    const [deleted] = await tx
      .delete(listing_media)
      .where(
        and(
          eq(listing_media.id, mediaId),
          eq(listing_media.productId, productId),
          eq(listing_media.sellerId, sellerId),
        ),
      )
      .returning({ id: listing_media.id, objectKey: listing_media.objectKey });

    if (!deleted) {
      throw new OrderError(404, "Listing media item not found.");
    }

    const [remaining] = await tx
      .select({ total: count() })
      .from(listing_media)
      .where(eq(listing_media.productId, productId));

    return {
      deletedId: deleted.id,
      objectKey: deleted.objectKey,
      count: Number(remaining?.total ?? 0),
    };
  });

  await deleteFromS3(result.objectKey).catch((err) => {
    console.warn("Failed to remove listing media object from S3", err);
  });

  return {
    deletedId: result.deletedId,
    count: result.count,
    maxCount: MAX_LISTING_MEDIA,
  };
}
