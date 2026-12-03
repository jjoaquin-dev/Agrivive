import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { adminIdParams } from "../model/super-admin.admins";
import { adminPermissionsBody } from "../model/super-admin.permissions";
import { grantAdminPermissions } from "../services/super-admin.permissions.grant";
import { replaceAdminPermissions } from "../services/super-admin.permissions.replace";
import { clearAdminPermissions } from "../services/super-admin.permissions.clear";

function permFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const superAdminPermissionsRoute = new Elysia()
  .use(sessionAuth)
  .post(
    "/admins/:id/permissions",
    async ({ session, request, params, body, status }) => {
      try {
        return await grantAdminPermissions(session.userId, params.id, body.permissions, request.headers);
      } catch (error) {
        return permFailure(error, status, "Could not grant permissions");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminPermissionsBody },
  )
  .put(
    "/admins/:id/permissions",
    async ({ session, request, params, body, status }) => {
      try {
        return await replaceAdminPermissions(session.userId, params.id, body.permissions, request.headers);
      } catch (error) {
        return permFailure(error, status, "Could not replace permissions");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminPermissionsBody },
  )
  .delete(
    "/admins/:id/permissions",
    async ({ session, request, params, status }) => {
      try {
        return await clearAdminPermissions(session.userId, params.id, request.headers);
      } catch (error) {
        return permFailure(error, status, "Could not clear permissions");
      }
    },
    { role: ["super_admin"], params: adminIdParams },
  );
