import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { readAdminSessionMe } from "../services/admin.me.read";
import { readAdminFeatures } from "../services/admin.features.list";

export const adminMeRoute = new Elysia()
  .use(sessionAuth)
  .get(
    "/me",
    async ({ session, status }) => {
      try {
        return await readAdminSessionMe(session.userId);
      } catch (error) {
        if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
        console.error("Failed to read admin session", error);
        return status(500, { message: "Failed to read admin session" });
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
        console.error("Failed to read feature flags", error);
        return status(500, { message: "Failed to read feature flags" });
      }
    },
    { role: ["admin", "super_admin"] },
  );
