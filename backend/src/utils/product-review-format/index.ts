import { asc, inArray } from "drizzle-orm";
import { db } from "../../db";
import { product_review_media, product_reviews } from "../../db/schema";
import { createPrivateDownloadUrl } from "../s3/private-download";
import { reviewEditDeadline } from "../review-format";

export type ShapedProductReviewPhoto = {
  id: string;
  url: string;
};

export type ShapedProductReview = {
  id: string;
  orderId: string;
  orderItemId: string;
  productId: string;
  rating: number;
  review: string | null;
  photos: ShapedProductReviewPhoto[];
  photoUrls: string[];
  sellerResponse: string | null;
  createdAt: string;
  updatedAt: string | null;
  editableUntil: string;
};

export async function readProductReviewPhotosMap(reviewIds: string[]) {
  const byReview = new Map<string, ShapedProductReviewPhoto[]>();
  if (!reviewIds.length) return byReview;

  const rows = await db
    .select()
    .from(product_review_media)
    .where(inArray(product_review_media.reviewId, reviewIds))
    .orderBy(asc(product_review_media.sortOrder), asc(product_review_media.createdAt));

  const urls = await Promise.all(
    rows.map((row) => createPrivateDownloadUrl(row.objectKey, 3600).catch(() => null)),
  );

  rows.forEach((row, index) => {
    const url = urls[index];
    if (!url) return;
    const list = byReview.get(row.reviewId) ?? [];
    list.push({ id: row.id, url });
    byReview.set(row.reviewId, list);
  });

  return byReview;
}

export function shapeProductReview(
  row: typeof product_reviews.$inferSelect,
  photos: ShapedProductReviewPhoto[],
): ShapedProductReview {
  return {
    id: row.id,
    orderId: row.orderId,
    orderItemId: row.orderItemId,
    productId: row.productId,
    rating: row.rating,
    review: row.review,
    photos,
    photoUrls: photos.map((p) => p.url),
    sellerResponse: row.sellerResponse,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
    editableUntil: reviewEditDeadline(row.createdAt).toISOString(),
  };
}
