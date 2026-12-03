import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  adminCreateBody,
  adminIdParams,
  adminListQuery,
  adminPromoteBody,
  adminStatusActionBody,
  adminUpdateBody,
  promotableBuyersQuery,
} from "../model/super-admin.admins";
import { createAdminAccount } from "../services/super-admin.admin.create";
import { listAdminAccounts } from "../services/super-admin.admin.list";
import { getAdminAccount } from "../services/super-admin.admin.get";
import { updateAdminAccount } from "../services/super-admin.admin.update";
import { sendAdminPasswordReset } from "../services/super-admin.admin.reset-password";
import { suspendAdminAccount } from "../services/super-admin.admin.suspend";
import { deactivateAdminAccount } from "../services/super-admin.admin.deactivate";
import { reactivateAdminAccount } from "../services/super-admin.admin.reactivate";
import { promoteBuyerToAdmin } from "../services/super-admin.admin.promote";
import { demoteAdminToBuyer } from "../services/super-admin.admin.demote";
import { searchPromotableBuyers } from "../services/super-admin.buyers.search";

function superAdminFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const superAdminAdminsRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/promotable-buyers",
    async ({ query, status }) => {
      try {
        return await searchPromotableBuyers(query.search, query.limit);
      } catch (error) {
        return superAdminFailure(error, status, "Could not search Buyers");
      }
    },
    { role: ["super_admin"], query: promotableBuyersQuery },
  )
  .get(
    "/admins",
    async ({ query, status }) => {
      try {
        return await listAdminAccounts(query);
      } catch (error) {
        return superAdminFailure(error, status, "Could not list Admin accounts");
      }
    },
    { role: ["super_admin"], query: adminListQuery },
  )
  .post(
    "/admins",
    async ({ session, request, body, status }) => {
      try {
        return status(201, await createAdminAccount(session.userId, body, request.headers));
      } catch (error) {
        return superAdminFailure(error, status, "Could not create Admin account");
      }
    },
    { role: ["super_admin"], body: adminCreateBody },
  )
  .post(
    "/admins/promote",
    async ({ session, request, body, status }) => {
      try {
        return await promoteBuyerToAdmin(session.userId, body, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not promote Buyer to Admin");
      }
    },
    { role: ["super_admin"], body: adminPromoteBody },
  )
  .get(
    "/admins/:id",
    async ({ params, status }) => {
      try {
        return await getAdminAccount(params.id);
      } catch (error) {
        return superAdminFailure(error, status, "Could not load Admin account");
      }
    },
    { role: ["super_admin"], params: adminIdParams },
  )
  .patch(
    "/admins/:id",
    async ({ session, request, params, body, status }) => {
      try {
        return await updateAdminAccount(session.userId, params.id, body, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not update Admin account");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminUpdateBody },
  )
  .post(
    "/admins/:id/reset-password",
    async ({ session, request, params, status }) => {
      try {
        return await sendAdminPasswordReset(session.userId, params.id, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not send password reset email");
      }
    },
    { role: ["super_admin"], params: adminIdParams },
  )
  .post(
    "/admins/:id/suspend",
    async ({ session, request, params, body, status }) => {
      try {
        return await suspendAdminAccount(session.userId, params.id, body?.reason, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not suspend Admin account");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminStatusActionBody },
  )
  .post(
    "/admins/:id/deactivate",
    async ({ session, request, params, body, status }) => {
      try {
        return await deactivateAdminAccount(session.userId, params.id, body?.reason, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not deactivate Admin account");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminStatusActionBody },
  )
  .post(
    "/admins/:id/reactivate",
    async ({ session, request, params, body, status }) => {
      try {
        return await reactivateAdminAccount(session.userId, params.id, body?.reason, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not reactivate Admin account");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminStatusActionBody },
  )
  .post(
    "/admins/:id/demote",
    async ({ session, request, params, body, status }) => {
      try {
        return await demoteAdminToBuyer(session.userId, params.id, body?.reason, request.headers);
      } catch (error) {
        return superAdminFailure(error, status, "Could not demote Admin account");
      }
    },
    { role: ["super_admin"], params: adminIdParams, body: adminStatusActionBody },
  );
