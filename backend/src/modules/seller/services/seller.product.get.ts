import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { sellers_product } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { requireVerifiedSeller } from "../../../utils/seller-access";
import { readListingMediaMap, resolvePrimaryListingImage } from "../../../utils/listing-media";
import { readSellerProductPriceDrop } from "./seller.product.price-reduction";

export async function getSellerProduct(sellerId: string, productId: string) {
  const product = await db.transaction(async (tx) => {
    await requireVerifiedSeller(tx, sellerId);
    const [owned] = await tx.select({ id: sellers_product.id }).from(sellers_product).where(and(
      eq(sellers_product.id, productId), eq(sellers_product.userId, sellerId),
    )).limit(1);
    const product = owned ? await readSellerProductPriceDrop(tx, owned.id) : null;
    if (!product) throw new OrderError(404, "Product not found");
    return product;
  });
  const mediaMap = await readListingMediaMap([product.id]);
  const media = mediaMap.get(product.id) ?? [];
  return {
    ...product,
    displayImageUrl: await resolvePrimaryListingImage(media, product.imagUrl, sellerId),
    media,
  };
}
