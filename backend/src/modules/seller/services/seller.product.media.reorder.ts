import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";

export async function reorderSellerProductMedia(
  sellerId: string,
  productId: string,
  mediaIds: string[],
) {
  return db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
    const [product] = await tx
      .select({ id: sellers_product.id })
      .from(sellers_product)
      .where(and(eq(sellers_product.id, productId), eq(sellers_product.userId, sellerId)))
      .limit(1);
    if (!product) throw new OrderError(404, "Product not found");

    const rows = await tx
      .select({ id: listing_media.id })
      .from(listing_media)
      .where(eq(listing_media.productId, productId));

    const existingIds = new Set(rows.map((r) => r.id));
    if (mediaIds.length !== existingIds.size || mediaIds.some((id) => !existingIds.has(id))) {
      throw new OrderError(400, "Provide all current media IDs in the desired order.");
    }

    for (let i = 0; i < mediaIds.length; i++) {
      await tx
        .update(listing_media)
        .set({ sortOrder: i })
        .where(and(eq(listing_media.id, mediaIds[i]!), eq(listing_media.productId, productId)));
    }

    return { ok: true };
  });
}
