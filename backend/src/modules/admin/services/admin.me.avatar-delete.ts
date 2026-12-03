import { removeUserAvatar } from "../../../utils/s3-avatar";

export async function deleteAdminMeAvatar(userId: string) {
  return removeUserAvatar(userId);
}
