import Elysia from "elysia";
import { documentsEndpointRoute } from "./index/documents";

export const documentsRoute = new Elysia({ prefix: "/documents" }).use(documentsEndpointRoute);
