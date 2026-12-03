import { asc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { listing_media, sellers_product } from "../../../db/schema";

export type SocialMediaItem = {
  id: string;
  mediaType: "image" | "video";
  contentType: string;
  url: string;
};

function publicUrl(base: string | undefined, path: string) {
  const origin = base?.trim().replace(/\/$/, "");
  if (!origin) return path;
  try {
    return new URL(path, origin).toString();
  } catch {
    return path;
  }
}

function normalizedSocialContentType(mediaType: string, rawType: string, keyOrUrl: string): string {
  const cleaned = (rawType || "").split(";")[0]?.trim().toLowerCase() ?? "";
  if (mediaType === "video") {
    if (cleaned === "video/quicktime" || cleaned === "video/x-m4v" || /\.(mov|m4v)(\?|$)/i.test(keyOrUrl)) {
      return "video/mp4";
    }
    return cleaned || "video/mp4";
  }
  return cleaned || "image/jpeg";
}

/** Resolves all ordered listing photos and videos for social publishing, falling back to legacy imagUrl. */
export async function listSocialProductMedia(productId: string, apiBase: string | undefined): Promise<SocialMediaItem[]> {
  const [rows, [product]] = await Promise.all([
    db.select({
      id: listing_media.id,
      mediaType: listing_media.mediaType,
      contentType: listing_media.contentType,
      objectKey: listing_media.objectKey,
    })
      .from(listing_media)
      .where(eq(listing_media.productId, productId))
      .orderBy(asc(listing_media.sortOrder), asc(listing_media.createdAt)),
    db.select({ imagUrl: sellers_product.imagUrl })
      .from(sellers_product)
      .where(eq(sellers_product.id, productId))
      .limit(1),
  ]);

  if (rows.length > 0) {
    return rows.map((row) => ({
      id: row.id,
      mediaType: row.mediaType === "video" ? "video" : "image",
      contentType: normalizedSocialContentType(row.mediaType, row.contentType, row.objectKey),
      url: publicUrl(apiBase, `/integrations/media/social-products/${productId}?mediaId=${encodeURIComponent(row.id)}`),
    }));
  }

  if (product?.imagUrl) {
    const ext = product.imagUrl.split("?")[0]?.split(".").pop()?.toLowerCase() ?? "";
    const contentType = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return [{
      id: "legacy",
      mediaType: "image",
      contentType,
      url: publicUrl(apiBase, `/integrations/media/social-products/${productId}`),
    }];
  }

  return [];
}
