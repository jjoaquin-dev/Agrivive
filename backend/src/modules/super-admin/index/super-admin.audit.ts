import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { auditLogsQuery } from "../model/super-admin.audit";
import { listSystemAuditLogs } from "../services/super-admin.audit.list";

export const superAdminAuditRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/audit-logs",
    async ({ query, status }) => {
      try {
        return await listSystemAuditLogs(query);
      } catch (error) {
        console.error("Could not read audit logs", error);
        return status(500, { message: "Could not read audit logs" });
      }
    },
    { role: ["super_admin"], query: auditLogsQuery },
  );
