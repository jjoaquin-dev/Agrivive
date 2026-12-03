import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { INVESTIGATION_PERMISSIONS } from "../../../utils/admin-permissions";
import {
  adminBlockOrDeactivateBody,
  adminLiftBlockBody,
  adminLiftSuspensionBody,
  adminModerationHistoryQuery,
  adminSuspendBody,
  adminUserIdParams,
  adminUserListQuery,
  adminWarnBody,
} from "../model/admin.users";
import { listModeratableUsers } from "../services/admin.users.list";
import { getUserInvestigation } from "../services/admin.users.get";
import { listUserModerationHistory } from "../services/admin.users.moderation-history";
import { warnUserAccount } from "../services/admin.users.warn";
import { suspendUserAccount } from "../services/admin.users.suspend";
import { liftUserSuspension } from "../services/admin.users.lift-suspension";
import { blockUserAccount } from "../services/admin.users.block";
import { deactivateUserAccount } from "../services/admin.users.deactivate";
import { liftUserBlockOrDeactivation } from "../services/admin.users.lift-block";

function modFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const adminUsersRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/users",
    async ({ query, status }) => {
      try {
        return await listModeratableUsers(query);
      } catch (error) {
        return modFailure(error, status, "Could not list users");
      }
    },
    { adminGuard: { anyPermission: INVESTIGATION_PERMISSIONS }, query: adminUserListQuery },
  )
  .get(
    "/users/:id",
    async ({ params, status }) => {
      try {
        return await getUserInvestigation(params.id);
      } catch (error) {
        return modFailure(error, status, "Could not load user investigation");
      }
    },
    { adminGuard: { anyPermission: INVESTIGATION_PERMISSIONS }, params: adminUserIdParams },
  )
  .get(
    "/users/:id/moderation-history",
    async ({ params, query, status }) => {
      try {
        return await listUserModerationHistory(params.id, query.limit, query.offset);
      } catch (error) {
        return modFailure(error, status, "Could not load moderation history");
      }
    },
    {
      adminGuard: { anyPermission: INVESTIGATION_PERMISSIONS },
      params: adminUserIdParams,
      query: adminModerationHistoryQuery,
    },
  )
  .post(
    "/users/:id/warn",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await warnUserAccount(session.userId, user.role, params.id, body, request.headers);
      } catch (error) {
        return modFailure(error, status, "Could not warn user");
      }
    },
    { adminGuard: { permission: "users.warn" }, params: adminUserIdParams, body: adminWarnBody },
  )
  .post(
    "/users/:id/suspend",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await suspendUserAccount(session.userId, user.role, params.id, body, request.headers);
      } catch (error) {
        return modFailure(error, status, "Could not suspend user");
      }
    },
    { adminGuard: { permission: "users.suspend" }, params: adminUserIdParams, body: adminSuspendBody },
  )
  .post(
    "/users/:id/lift-suspension",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await liftUserSuspension(session.userId, user.role, params.id, body.reason, request.headers);
      } catch (error) {
        return modFailure(error, status, "Could not lift suspension");
      }
    },
    {
      adminGuard: { permission: "users.suspend" },
      params: adminUserIdParams,
      body: adminLiftSuspensionBody,
    },
  )
  .post(
    "/users/:id/block",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await blockUserAccount(session.userId, user.role, params.id, body, request.headers);
      } catch (error) {
        return modFailure(error, status, "Could not block user");
      }
    },
    {
      adminGuard: { permission: "users.block" },
      params: adminUserIdParams,
      body: adminBlockOrDeactivateBody,
    },
  )
  .post(
    "/users/:id/deactivate",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await deactivateUserAccount(session.userId, user.role, params.id, body, request.headers);
      } catch (error) {
        return modFailure(error, status, "Could not deactivate user");
      }
    },
    {
      adminGuard: { permission: "users.block" },
      params: adminUserIdParams,
      body: adminBlockOrDeactivateBody,
    },
  )
  .post(
    "/users/:id/lift-block",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await liftUserBlockOrDeactivation(
          session.userId,
          user.role,
          params.id,
          body.reason,
          request.headers,
        );
      } catch (error) {
        return modFailure(error, status, "Could not lift block or deactivation");
      }
    },
    {
      adminGuard: { permission: "users.block" },
      params: adminUserIdParams,
      body: adminLiftBlockBody,
    },
  );
