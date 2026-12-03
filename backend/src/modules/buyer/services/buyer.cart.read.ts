import { asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { cart_items, carts, sellers_product, sellers_profile, user } from "../../../db/schema";
import { readListingMediaMap, resolvePrimaryListingImage } from "../../../utils/listing-media";
import { readProductRatings } from "../../../utils/product-rating";

export async function readBuyerCart(buyerId: string) {
  const [cart] = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.buyerId, buyerId))
    .limit(1);
  if (!cart) return { items: [] };

  const rows = await db
    .select({
      cartItemId: cart_items.id,
      quantity: cart_items.quantity,
      id: sellers_product.id,
      productName: sellers_product.productName,
      imagUrl: sellers_product.imagUrl,
      productPrice: sellers_product.productPrice,
      basePrice: sellers_product.basePrice,
      productQty: sellers_product.productQty,
      scalingType: sellers_product.scalingType,
      productType: sellers_product.productType,
      isActive: sellers_product.isActive,
      isMarketable: sellers_product.isMarketable,
      sellerId: sellers_profile.userId,
      sellerName: user.name,
      shopName: sellers_profile.shopName,
      detailAddress: sellers_profile.detailAddress,
      pickupInstructions: sellers_profile.pickupInstructions,
      latitude: sellers_profile.latitude,
      longitude: sellers_profile.longitude,
    })
    .from(cart_items)
    .innerJoin(sellers_product, eq(sellers_product.id, cart_items.productId))
    .innerJoin(sellers_profile, eq(sellers_profile.userId, sellers_product.userId))
    .innerJoin(user, eq(user.id, sellers_product.userId))
    .where(eq(cart_items.cartId, cart.id))
    .orderBy(asc(cart_items.createdAt));

  const productIds = rows.map((r) => r.id);
  const [ratingsByProduct, mediaByProduct] = await Promise.all([
    readProductRatings(productIds),
    readListingMediaMap(productIds),
  ]);

  const items = await Promise.all(
    rows.map(async (row) => {
      const stock = Number(row.productQty ?? 0);
      const isAvailable = row.isActive && row.isMarketable && stock > 0;
      const rating = ratingsByProduct.get(row.id);
      const imageUrl = await resolvePrimaryListingImage(
        mediaByProduct.get(row.id) ?? [],
        row.imagUrl,
        row.sellerId,
      );
      return {
        id: row.id,
        productName: row.productName,
        imageUrl,
        productPrice: row.productPrice ?? "0",
        basePrice: row.basePrice,
        productQty: row.productQty ?? "0",
        scalingType: row.scalingType,
        productType: row.productType,
        availability: isAvailable ? ("available" as const) : ("sold_out" as const),
        averageRating: rating?.average ?? null,
        reviewCount: rating?.count ?? 0,
        quantity: Number(row.quantity),
        seller: {
          id: row.sellerId,
          name: row.sellerName,
          shopName: row.shopName,
          detailAddress: row.detailAddress,
          pickupInstructions: row.pickupInstructions,
          latitude: row.latitude,
          longitude: row.longitude,
          distanceKm: null,
        },
      };
    }),
  );

  return { items };
}
