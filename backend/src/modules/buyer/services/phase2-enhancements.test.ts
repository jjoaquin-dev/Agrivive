import { beforeAll, beforeEach, describe, expect, mock, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { pushSchema } from "drizzle-kit/api-postgres";
import { sql } from "drizzle-orm";
import * as schema from "../../../db/schema";

process.env.TRUST_ACTIONS_ENABLED = "false";
const pg = drizzle({ client: new PGlite() });
const here = import.meta.dir;
mock.module(`${here}/../../../db/index.ts`, () => ({ db: pg }));
const uploadedKeys: string[] = [];
const deletedKeys: string[] = [];
mock.module(`${here}/../../../utils/s3/private-upload.ts`, () => ({
  uploadPrivateObject: async (p: { key: string }) => { uploadedKeys.push(p.key); return p.key; },
}));
mock.module(`${here}/../../../utils/s3/private-download.ts`, () => ({
  createPrivateDownloadUrl: async (key: string) => `https://signed.example/${key}`,
}));
mock.module(`${here}/../../../utils/s3/delete-object.ts`, () => ({
  deleteFromS3: async (key: string) => { deletedKeys.push(key); },
}));

const { createSellerProduct } = await import("../../seller/services/seller.product.create");
const { uploadSellerProductMedia } = await import("../../seller/services/seller.product.media.upload");
const { deleteSellerProductMedia } = await import("../../seller/services/seller.product.media.delete");
const { addBuyerCartItem } = await import("./buyer.cart.add");
const { updateBuyerCartItem } = await import("./buyer.cart.update");
const { syncBuyerCart } = await import("./buyer.cart.sync");
const { createBuyerSellerReview } = await import("./buyer.seller-review.create");
const { createBuyerProductReview } = await import("./buyer.product.review.create");
const { addBuyerProductReviewPhoto } = await import("./buyer.product.review.photo.add");
const { listMarketplaceProductReviews } = await import("../../marketplace/services/marketplace.product.reviews.list");
const { listMarketplaceProducts } = await import("../../marketplace/services/marketplace.products.list");

let seq = 0;
const png = () => new File([Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(32)])], "p.png", { type: "image/png" });

async function seedSeller(name: string, lat = 7.0731, lng = 125.6128) {
  const id = `seller-${++seq}`;
  await pg.insert(schema.user).values({ id, name, email: `${id}@test.dev`, emailVerified: true, role: ["seller"] });
  await pg.insert(schema.sellers_profile).values({
    userId: id, shopName: `${name} Stall`, detailAddress: "Bankerohan Market, Davao City",
    phoneNumber: "09171234567", latitude: lat, longitude: lng, isCurrent: true,
  });
  return id;
}

async function seedBuyer(name: string) {
  const id = `buyer-${++seq}`;
  await pg.insert(schema.user).values({ id, name, email: `${id}@test.dev`, emailVerified: true, role: ["buyer"] });
  return id;
}

async function seedCatalog(name: string) {
  const [row] = await pg.insert(schema.vegetable_catalog).values({
    filipinoName: name, englishName: name, searchAliases: [name], searchText: name.toLowerCase(),
    category: "Fruit Vegetables", sourceUrl: "https://example.com", reviewStatus: "approved", isActive: true,
  }).returning();
  return row!.id;
}

beforeAll(async () => {
  const result = await pushSchema(schema as never, pg as never);
  await result.apply();
});

beforeEach(async () => {
  uploadedKeys.length = 0;
  deletedKeys.length = 0;
  await pg.execute(sql`truncate table "user", "vegetable_catalog" cascade`);
});

describe("phase 2 enhancements", () => {
  test("listing media enforces max 9 combined files and deletes from S3", async () => {
    const sellerId = await seedSeller("Ana");
    const catalogId = await seedCatalog("Kamatis");
    const created = await createSellerProduct(sellerId, {
      catalogId,
      productPrice: 50,
      productQty: 10,
      scalingType: "kilo",
      isMarketable: true,
      media: [{ objectKey: `listing-media/${sellerId}/seed.png`, mediaType: "image", contentType: "image/png", sizeBytes: 40 }],
    });

    for (let i = 0; i < 8; i++) {
      await uploadSellerProductMedia(sellerId, created.id, png());
    }
    await expect(uploadSellerProductMedia(sellerId, created.id, png())).rejects.toMatchObject({ statusCode: 422 });

    const rows = await pg.select().from(schema.listing_media);
    expect(rows).toHaveLength(9);
    const removed = await deleteSellerProductMedia(sellerId, created.id, rows[1]!.id);
    expect(removed.count).toBe(8);
    expect(deletedKeys).toHaveLength(1);
  });

  test("DB cart validates stock, updates quantity, and syncs guest items", async () => {
    const sellerId = await seedSeller("Ben");
    const buyerId = await seedBuyer("Carl");
    const catalogId = await seedCatalog("Talong");
    const product = await createSellerProduct(sellerId, {
      catalogId, productPrice: 40, productQty: 5, scalingType: "kilo", isMarketable: true,
      media: [{ objectKey: `listing-media/${sellerId}/talong.png`, mediaType: "image", contentType: "image/png", sizeBytes: 40 }],
    });

    const added = await addBuyerCartItem(buyerId, product.id, 3);
    expect(added.items[0]?.quantity).toBe(3);

    const capped = await addBuyerCartItem(buyerId, product.id, 10);
    expect(capped.items[0]?.quantity).toBe(5);

    const updated = await updateBuyerCartItem(buyerId, product.id, 2);
    expect(updated.items[0]?.quantity).toBe(2);

    const synced = await syncBuyerCart(buyerId, [{ productId: product.id, quantity: 4 }]);
    expect(synced.items[0]?.quantity).toBe(4);
  });

  test("split seller review and multi-photo product review work independently", async () => {
    const sellerId = await seedSeller("Dina");
    const buyerId = await seedBuyer("Eli");
    const catalogId = await seedCatalog("Sitaw");
    const product = await createSellerProduct(sellerId, {
      catalogId, productPrice: 60, productQty: 10, scalingType: "kilo", isMarketable: true,
      media: [{ objectKey: `listing-media/${sellerId}/sitaw.png`, mediaType: "image", contentType: "image/png", sizeBytes: 40 }],
    });

    const [order] = await pg.insert(schema.orders).values({
      buyersId: buyerId, sellersId: sellerId, status: "completed", totalAmount: "60.00",
    }).returning();
    const [orderItem] = await pg.insert(schema.ordered_items).values({
      ordersId: order!.id, productId: product.id, productName: "Sitaw", scalingType: "kilo",
      quantity: "1.00", unitPrice: "60.00", subtotal: "60.00",
    }).returning();

    const sellerReview = await createBuyerSellerReview(buyerId, order!.id, { serviceRating: 5, review: "Fast handover" });
    expect(sellerReview.productRating).toBeNull();
    expect(sellerReview.serviceRating).toBe(5);

    const prodReview = await createBuyerProductReview(buyerId, product.id, {
      orderId: order!.id, orderItemId: orderItem!.id, rating: 4, review: "Crisp pods",
    });
    const withPhoto1 = await addBuyerProductReviewPhoto(buyerId, prodReview.id, png());
    const withPhoto2 = await addBuyerProductReviewPhoto(buyerId, prodReview.id, png());
    expect(withPhoto2.photoUrls).toHaveLength(2);
    expect(withPhoto1.id).toBe(prodReview.id);

    await expect(createBuyerProductReview(buyerId, product.id, { orderItemId: orderItem!.id, rating: 5 })).rejects.toMatchObject({ statusCode: 409 });

    const listed = await listMarketplaceProductReviews(product.id);
    expect(listed.count).toBe(1);
    expect(listed.average).toBe("4.0");
    expect(listed.reviews[0]?.photoUrls).toHaveLength(2);
  });

  test("marketplace supports explicit lowest_price, newest, and nearest sorting", async () => {
    const nearSeller = await seedSeller("Near", 7.0731, 125.6128);
    const farSeller = await seedSeller("Far", 7.1800, 125.6200);
    const cat1 = await seedCatalog("Repolyo");
    const cat2 = await seedCatalog("Karot");

    const p1 = await createSellerProduct(farSeller, {
      catalogId: cat1, productPrice: 30, productQty: 5, scalingType: "kilo", isMarketable: true,
      media: [{ objectKey: `listing-media/${farSeller}/p1.png`, mediaType: "image", contentType: "image/png", sizeBytes: 40 }],
    });
    const p2 = await createSellerProduct(nearSeller, {
      catalogId: cat2, productPrice: 90, productQty: 5, scalingType: "kilo", isMarketable: true,
      media: [{ objectKey: `listing-media/${nearSeller}/p2.png`, mediaType: "image", contentType: "image/png", sizeBytes: 40 }],
    });

    const byPrice = await listMarketplaceProducts({ sortBy: "lowest_price", limit: 10 });
    expect(byPrice.products.map((p) => p.id)).toEqual([p1.id, p2.id]);

    const byNearest = await listMarketplaceProducts({
      sortBy: "nearest", latitude: 7.0731, longitude: 125.6128, limit: 10,
    });
    expect(byNearest.products.map((p) => p.id)).toEqual([p2.id, p1.id]);

    const byNewest = await listMarketplaceProducts({ sortBy: "newest", limit: 1 });
    expect(byNewest.products).toHaveLength(1);
    expect(byNewest.nextCursor).not.toBeNull();
  });
});
