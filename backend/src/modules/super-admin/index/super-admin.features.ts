import Elysia from "elysia";
import { sessionAuth } from "../../auth/services/auth.session";
import { OrderError } from "../../../utils/order-types";
import { featureFlagParams, featureFlagToggleBody } from "../model/super-admin.features";
import { toggleSystemFeatureFlag } from "../services/super-admin.feature.toggle";

export const superAdminFeaturesRoute = new Elysia()
  .use(sessionAuth)
  .patch(
    "/features/:key",
    async ({ session, request, params, body, status }) => {
      try {
        return await toggleSystemFeatureFlag(session.userId, params.key, body.enabled, request.headers);
      } catch (error) {
        if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
        console.error("Could not toggle feature flag", error);
        return status(500, { message: "Could not toggle feature flag" });
      }
    },
    { role: ["super_admin"], params: featureFlagParams, body: featureFlagToggleBody },
  );
