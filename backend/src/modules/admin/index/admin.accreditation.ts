import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  accreditationApproveBody,
  accreditationDocParams,
  accreditationIdParams,
  accreditationListQuery,
  accreditationRejectBody,
} from "../model/admin.accreditation";
import { listAccreditationApplications } from "../services/admin.accreditation.list";
import { getAccreditationApplication } from "../services/admin.accreditation.get";
import { getAccreditationApplicationDocument } from "../services/admin.accreditation.document";
import { approveAccreditationApplication } from "../services/admin.accreditation.approve";
import { rejectAccreditationApplication } from "../services/admin.accreditation.reject";

function accreditationError(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

const guard = {
  permission: "accreditation.review" as const,
  featureFlag: "accreditation" as const,
};

export const adminAccreditationRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/accreditation",
    async ({ query, status }) => {
      try {
        return await listAccreditationApplications(query);
      } catch (error) {
        return accreditationError(error, status, "Could not list accreditation applications");
      }
    },
    { adminGuard: guard, query: accreditationListQuery },
  )
  .get(
    "/accreditation/:id",
    async ({ params, status }) => {
      try {
        return await getAccreditationApplication(params.id);
      } catch (error) {
        return accreditationError(error, status, "Could not load accreditation application");
      }
    },
    { adminGuard: guard, params: accreditationIdParams },
  )
  .get(
    "/accreditation/:id/documents/:docId",
    async ({ params, status }) => {
      try {
        return await getAccreditationApplicationDocument(params.id, params.docId);
      } catch (error) {
        return accreditationError(error, status, "Could not open application document");
      }
    },
    { adminGuard: guard, params: accreditationDocParams },
  )
  .post(
    "/accreditation/:id/approve",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await approveAccreditationApplication(
          session.userId,
          user.role,
          params.id,
          body?.reviewNote,
          request.headers,
        );
      } catch (error) {
        return accreditationError(error, status, "Could not approve accreditation application");
      }
    },
    { adminGuard: guard, params: accreditationIdParams, body: accreditationApproveBody },
  )
  .post(
    "/accreditation/:id/reject",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await rejectAccreditationApplication(
          session.userId,
          user.role,
          params.id,
          body.reviewNote,
          request.headers,
        );
      } catch (error) {
        return accreditationError(error, status, "Could not reject accreditation application");
      }
    },
    { adminGuard: guard, params: accreditationIdParams, body: accreditationRejectBody },
  );
