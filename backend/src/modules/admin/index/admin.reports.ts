import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import {
  adminReportIdParams,
  adminReportListQuery,
  adminReportStatusBody,
} from "../model/admin.reports";
import { listAdminReports } from "../services/admin.reports.list";
import { getAdminReport } from "../services/admin.reports.get";
import { updateAdminReportStatus } from "../services/admin.reports.status";

function reportFailure(error: unknown, status: (code: any, body: any) => any, fallback: string) {
  if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
  console.error(fallback, error);
  return status(500, { message: fallback });
}

export const adminReportsRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/reports",
    async ({ query, status }) => {
      try {
        return await listAdminReports(query);
      } catch (error) {
        return reportFailure(error, status, "Could not list reports");
      }
    },
    { adminGuard: { permission: "reports.manage" }, query: adminReportListQuery },
  )
  .get(
    "/reports/:id",
    async ({ params, status }) => {
      try {
        return await getAdminReport(params.id);
      } catch (error) {
        return reportFailure(error, status, "Could not load report");
      }
    },
    { adminGuard: { permission: "reports.manage" }, params: adminReportIdParams },
  )
  .patch(
    "/reports/:id/status",
    async ({ user, session, request, params, body, status }) => {
      try {
        return await updateAdminReportStatus(
          session.userId,
          user.role,
          params.id,
          body,
          request.headers,
        );
      } catch (error) {
        return reportFailure(error, status, "Could not update report status");
      }
    },
    {
      adminGuard: { permission: "reports.manage" },
      params: adminReportIdParams,
      body: adminReportStatusBody,
    },
  );
