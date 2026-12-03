import Elysia, { t } from "elysia";
import { OrderError } from "../../../utils/order-types";
import { getPublicSocialProductImage } from "../services/integrations.social-product-image";

export const integrationsSocialProductImageRoute = new Elysia()
  .get("/integrations/media/social-products/:id", async ({ params, query, status }) => {
    try {
      const media = await getPublicSocialProductImage(params.id, query.mediaId);
      return new Response(media.body, {
        headers: {
          "Content-Type": media.contentType,
          ...(media.contentLength != null ? { "Content-Length": String(media.contentLength) } : {}),
          "Cache-Control": "public, max-age=300",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      if (error instanceof OrderError) return status(error.statusCode, { message: error.message });
      console.error("Public social product media request failed", error);
      return status(500, { message: "Could not load product media" });
    }
  }, {
    params: t.Object({ id: t.String({ format: "uuid" }) }),
    query: t.Object({ mediaId: t.Optional(t.String({ format: "uuid" })) }),
  });
