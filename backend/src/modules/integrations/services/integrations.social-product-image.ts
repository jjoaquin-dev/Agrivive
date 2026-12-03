import { GetObjectCommand } from "@aws-sdk/client-s3";
import { and, asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";
import { getS3Client } from "../../../utils/s3";
import { validateProductImageReference } from "../../../utils/product-image";
import { OrderError } from "../../../utils/order-types";

function resolveMediaContentType(mediaType: string, rawType: string, key: string): string {
  const cleaned = (rawType || "").split(";")[0]?.trim().toLowerCase() ?? "";
  if (mediaType === "video") {
    if (cleaned === "video/quicktime" || cleaned === "video/x-m4v" || /\.(mov|m4v)(\?|$)/i.test(key)) {
      return "video/mp4";
    }
    return cleaned || "video/mp4";
  }
  return cleaned || "image/jpeg";
}

export async function getPublicSocialProductImage(productId: string, mediaId?: string) {
  const [product] = await db.select({
    id: sellers_product.id,
    sellerId: sellers_product.userId,
    imageUrl: sellers_product.imagUrl,
    isActive: sellers_product.isActive,
    isMarketable: sellers_product.isMarketable,
    quantity: sellers_product.productQty,
    price: sellers_product.productPrice,
  }).from(sellers_product).where(eq(sellers_product.id, productId)).limit(1);

  if (!product || !product.isActive || !product.isMarketable || Number(product.quantity ?? 0) <= 0 || Number(product.price ?? 0) <= 0) {
    throw new OrderError(404, "Product media not found");
  }

  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  const region = process.env.AWS_REGION || "ap-southeast-1";
  if (!bucket) throw new OrderError(404, "Product media storage not configured");

  let objectKey: string | null = null;
  let contentType = "image/jpeg";

  if (mediaId) {
    const [media] = await db.select({
      objectKey: listing_media.objectKey,
      mediaType: listing_media.mediaType,
      contentType: listing_media.contentType,
    }).from(listing_media).where(and(eq(listing_media.id, mediaId), eq(listing_media.productId, productId))).limit(1);
    if (!media) throw new OrderError(404, "Product media not found");
    objectKey = media.objectKey;
    contentType = resolveMediaContentType(media.mediaType, media.contentType, media.objectKey);
  } else if (product.imageUrl) {
    try { validateProductImageReference(product.imageUrl, product.sellerId); }
    catch { throw new OrderError(404, "Product media not found"); }
    const url = new URL(product.imageUrl);
    if (url.hostname !== `${bucket}.s3.${region}.amazonaws.com`) {
      throw new OrderError(404, "Product photo is not hosted on Agrivive storage");
    }
    objectKey = decodeURIComponent(url.pathname.slice(1));
    const extension = url.pathname.toLowerCase().split(".").pop();
    contentType = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
  } else {
    const rows = await db.select({
      objectKey: listing_media.objectKey,
      mediaType: listing_media.mediaType,
      contentType: listing_media.contentType,
    }).from(listing_media).where(eq(listing_media.productId, productId))
      .orderBy(asc(listing_media.sortOrder), asc(listing_media.createdAt));
    const chosen = rows.find((r) => r.mediaType === "image") ?? rows[0];
    if (!chosen) throw new OrderError(404, "Product media not found");
    objectKey = chosen.objectKey;
    contentType = resolveMediaContentType(chosen.mediaType, chosen.contentType, chosen.objectKey);
  }

  const result = await getS3Client().send(new GetObjectCommand({ Bucket: bucket, Key: objectKey }));
  if (!result.Body) throw new OrderError(404, "Product media not found");

  return {
    body: result.Body.transformToWebStream(),
    contentType,
    contentLength: result.ContentLength,
  };
}
