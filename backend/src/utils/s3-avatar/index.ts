import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import { user } from "../../db/schema";
import { inspectSafeMedia } from "../media-safety";
import { OrderError } from "../order-types";
import { getS3Client, uploadToS3 } from "../s3";
import { deleteFromS3 } from "../s3/delete-object";

function getManagedAvatarKey(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  const region = process.env.AWS_REGION || "ap-southeast-1";
  if (!bucket) return null;
  try {
    const url = new URL(imageUrl);
    if (url.origin !== `https://${bucket}.s3.${region}.amazonaws.com`) return null;
    if (url.username || url.password || !url.pathname.startsWith("/avatars/")) return null;
    return decodeURIComponent(url.pathname.slice(1));
  } catch {
    return null;
  }
}

export async function getAvatarDisplayUrl(imageUrl: string | null): Promise<string | null> {
  if (!imageUrl) return null;

  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  const region = process.env.AWS_REGION || "ap-southeast-1";
  const bucketOrigin = `https://${bucket}.s3.${region}.amazonaws.com`;

  // Preserve existing external images without signing arbitrary hosts or keys.
  if (!bucket || url.origin !== bucketOrigin) {
    return url.protocol === "https:" || url.protocol === "http:" ? imageUrl : null;
  }
  const objectKey = getManagedAvatarKey(imageUrl);
  if (!objectKey) return null;

  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({ Bucket: bucket, Key: objectKey }),
    { expiresIn: 3600 },
  );
}

export async function uploadUserAvatar(
  userId: string,
  file: File,
): Promise<{ success: boolean; imageUrl: string }> {
  if (!file) throw new OrderError(400, "No image file provided");
  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = inspectSafeMedia({
    buffer,
    mimeType: file.type,
    fileName: file.name,
    allowedKinds: ["image"],
  });
  const ext = detected.ext === "png" || detected.ext === "webp" ? detected.ext : "jpg";
  const key = `avatars/${userId}/${Date.now()}.${ext}`;

  const [existing] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId)).limit(1);
  const imageUrl = await uploadToS3({ buffer, key, contentType: detected.contentType });
  await db.update(user).set({ image: imageUrl }).where(eq(user.id, userId));

  const oldKey = getManagedAvatarKey(existing?.image ?? null);
  if (oldKey && oldKey !== key) {
    await deleteFromS3(oldKey).catch(() => {});
  }

  return {
    success: true,
    imageUrl: (await getAvatarDisplayUrl(imageUrl)) || imageUrl,
  };
}

export async function removeUserAvatar(userId: string): Promise<{ success: boolean; imageUrl: null }> {
  const [existing] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId)).limit(1);
  await db.update(user).set({ image: null }).where(eq(user.id, userId));
  const oldKey = getManagedAvatarKey(existing?.image ?? null);
  if (oldKey) {
    await deleteFromS3(oldKey).catch(() => {});
  }
  return { success: true, imageUrl: null };
}
