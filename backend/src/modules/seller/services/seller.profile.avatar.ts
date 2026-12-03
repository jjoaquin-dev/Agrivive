import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { uploadToS3 } from "../../../utils/s3";
import { OrderError } from "../../../utils/order-types";
import { inspectSafeMedia } from "../../../utils/media-safety";

export async function updateSellerAvatar(
  userId: string,
  file: File,
): Promise<{ success: boolean; imageUrl: string }> {
  if (!file || file.size <= 0) {
    throw new OrderError(400, "No image file provided");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = inspectSafeMedia({
    buffer,
    mimeType: file.type,
    fileName: file.name,
    allowedKinds: ["image"],
  });
  const key = `avatars/${userId}/${Date.now()}.${detected.ext}`;

  try {
    const imageUrl = await uploadToS3({
      buffer,
      key,
      contentType: detected.contentType,
    });

    await db.update(user).set({ image: imageUrl }).where(eq(user.id, userId));

    return { success: true, imageUrl };
  } catch (err: any) {
    if (err instanceof OrderError) throw err;
    console.error("[S3 Avatar Upload Error]:", err);
    throw new Error(err?.message || "Failed to upload profile picture to AWS S3");
  }
}
