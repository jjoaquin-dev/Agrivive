import { OrderError } from "../../../utils/order-types";
import { uploadUserAvatar } from "../../../utils/s3-avatar";

export async function updateAdminMeAvatar(
  userId: string,
  file: File,
): Promise<{ success: boolean; imageUrl: string }> {
  try {
    return await uploadUserAvatar(userId, file);
  } catch (error: any) {
    if (error instanceof OrderError) throw error;
    console.error("[Admin Avatar Upload Error]:", error);
    throw new Error(error?.message || "Failed to upload profile photo");
  }
}
