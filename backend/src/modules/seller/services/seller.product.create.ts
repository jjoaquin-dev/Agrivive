import { and, eq, sql } from "drizzle-orm";
import { db } from "../../../db";
import { listing_cycles, listing_media, sellers_product, vegetable_catalog } from "../../../db/schema";
import { priceToCents, quantityToHundredths } from "../../../utils/order-amount";
import { OrderError } from "../../../utils/order-types";
import type { SellerProductCreate } from "../model/seller.product.create";
import { requireSellerMayList } from "../../../utils/seller-access";
import { validateLowStockThreshold } from "../../../utils/product-threshold";
import { validateProductImageReference } from "../../../utils/product-image";
import { normalizeVegetableName } from "../../../utils/vegetable-identity";
import { validatePriceReductionConfig } from "../../../utils/price-reduction";
import { queueFirstPublicListing } from "../../../utils/seller-listing-event";
import { sendSellerListingNotices } from "../../../jobs/send-seller-listing-notices";
import { aboutFieldsToSave } from "../../../utils/product-about";
import { createSellerNotification } from "../../../utils/seller-notifications";
import { MAX_LISTING_MEDIA } from "../../../utils/listing-media";

export async function createSellerProduct(userId: string, body: SellerProductCreate) {
  validateLowStockThreshold(body.lowStockThreshold);
  const mediaItems = body.media ?? [];
  if (mediaItems.length > MAX_LISTING_MEDIA) {
    throw new OrderError(422, `You can attach at most ${MAX_LISTING_MEDIA} listing photos and videos combined.`);
  }
  if (!body.imagUrl && mediaItems.length === 0) {
    throw new OrderError(400, "Add at least one photo or video for your listing.");
  }
  if (body.imagUrl) {
    validateProductImageReference(body.imagUrl, userId);
  }
  const keyPrefix = `listing-media/${userId}/`;
  const seenKeys = new Set<string>();
  for (const item of mediaItems) {
    if (!item.objectKey.startsWith(keyPrefix) || item.objectKey.includes("..") || seenKeys.has(item.objectKey)) {
      throw new OrderError(400, "Choose listing media uploaded by your seller account.");
    }
    seenKeys.add(item.objectKey);
  }
  if (quantityToHundredths(body.productQty) === null) {
    throw new OrderError(400, "Product quantity must have at most two decimal places");
  }
  if (priceToCents(body.productPrice) === null) {
    throw new OrderError(400, "Product price must be between 1 and 99999999.99 with at most two decimal places");
  }
  validatePriceReductionConfig(body.productPrice, body.priceReductionAmount, body.minimumPrice);
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}), 3)`);
    await requireSellerMayList(tx, userId);
    let vegetableCatalogId: string | null = null;
    let productName: string;
    let productType: typeof sellers_product.$inferInsert.productType;

    if (body.catalogId) {
      const [catalog] = await tx.select({
        id: vegetable_catalog.id,
        filipinoName: vegetable_catalog.filipinoName,
        category: vegetable_catalog.category,
      }).from(vegetable_catalog).where(and(
        eq(vegetable_catalog.id, body.catalogId),
        eq(vegetable_catalog.isActive, true),
        eq(vegetable_catalog.reviewStatus, "approved"),
      )).limit(1);
      if (!catalog) throw new OrderError(400, "Choose an active vegetable from the catalog");
      vegetableCatalogId = catalog.id;
      productName = catalog.filipinoName.trim();
      productType = catalog.category;
    } else {
      const customName = body.productName?.replace(/\s+/g, " ").trim() ?? "";
      if (customName.length < 2 || !body.productType) {
        throw new OrderError(400, "Enter a vegetable name and category, or choose one from the catalog");
      }
      productName = customName;
      productType = body.productType;
    }

    const now = new Date();
    const { catalogId: _catalogId, media: _media, productName: _name, productType: _type, ...productFields } = body;
    const [created] = await tx
      .insert(sellers_product)
      .values({
        ...productFields,
        ...aboutFieldsToSave(body),
        imagUrl: body.imagUrl ?? null,
        vegetableCatalogId,
        productName,
        productType,
        productPrice: body.productPrice.toString(),
        basePrice: body.productPrice.toString(),
        priceReductionAmount: (body.priceReductionAmount ?? 0).toString(),
        minimumPrice: body.minimumPrice?.toString() ?? null,
        priceScheduleStartedAt: now,
        priceReductionPeriodsApplied: 0,
        productQty: body.productQty.toString(),
        lowStockThreshold: body.lowStockThreshold?.toString() ?? null,
        originalQty: body.productQty.toString(),
        publishedAt: now,
        isMarketable: body.isMarketable,
        userId,
      })
      .returning();

    if (!created) throw new Error("Failed to post product");
    if (mediaItems.length > 0) {
      await tx.insert(listing_media).values(
        mediaItems.map((item, index) => ({
          productId: created.id,
          sellerId: userId,
          mediaType: item.mediaType,
          objectKey: item.objectKey,
          contentType: item.contentType,
          sizeBytes: item.sizeBytes,
          sortOrder: index,
        })),
      );
    }
    await tx.insert(listing_cycles).values({
      productId: created.id,
      vegetableCatalogId,
      scalingType: body.scalingType,
      vegetableKey: normalizeVegetableName(productName),
      startedAt: now,
      originalQty: body.productQty.toString(),
    });
    await queueFirstPublicListing(tx, created.id);
    await createSellerNotification(tx, {
      sellerId: userId,
      kind: "listing_live",
      dedupeKey: `listing-live:${created.id}`,
      productId: created.id,
      payload: { productName },
    });
    return created;
  });

  void sendSellerListingNotices().catch(() => {});

  return result;
}
