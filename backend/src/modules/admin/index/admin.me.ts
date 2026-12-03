import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { adminMeAvatarModel, adminMeUpdateModel } from "../model/admin.me.update";
import { readAdminSessionMe } from "../services/admin.me.read";
import { updateAdminMeProfile } from "../services/admin.me.update";
import { updateAdminMeAvatar } from "../services/admin.me.avatar";
import { deleteAdminMeAvatar } from "../services/admin.me.avatar-delete";
import { readAdminFeatures } from "../services/admin.features.list";

function adminMeError(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const adminMeRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/me",
    async ({ session, status }) => {
      try {
        return await readAdminSessionMe(session.userId);
      } catch (error) {
        return adminMeError(error, status, "Failed to read admin session");
      }
    },
    { role: ["admin", "super_admin"] },
  )
  .patch(
    "/me",
    async ({ session, body, status }) => {
      try {
        return await updateAdminMeProfile(session.userId, body);
      } catch (error) {
        return adminMeError(error, status, "Failed to update admin profile");
      }
    },
    { role: ["admin", "super_admin"], body: adminMeUpdateModel },
  )
  .post(
    "/me/avatar",
    async ({ session, body, status }) => {
      try {
        return await updateAdminMeAvatar(session.userId, body.file);
      } catch (error) {
        return adminMeError(error, status, "Failed to upload admin profile photo");
      }
    },
    { role: ["admin", "super_admin"], body: adminMeAvatarModel },
  )
  .delete(
    "/me/avatar",
    async ({ session, status }) => {
      try {
        return await deleteAdminMeAvatar(session.userId);
      } catch (error) {
        return adminMeError(error, status, "Failed to remove admin profile photo");
      }
    },
    { role: ["admin", "super_admin"] },
  )
  .get(
    "/features",
    async ({ status }) => {
      try {
        return await readAdminFeatures();
      } catch (error) {
        return adminMeError(error, status, "Failed to read feature flags");
      }
    },
    { role: ["admin", "super_admin"] },
  );
