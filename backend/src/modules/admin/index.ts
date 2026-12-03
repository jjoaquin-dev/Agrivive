import Elysia from "elysia";
import { adminMeRoute } from "./index/admin.me";
import { adminPerformanceRoute } from "./index/admin.performance";
import { adminAccreditationRoute } from "./index/admin.accreditation";
import { adminReportsRoute } from "./index/admin.reports";
import { adminUsersRoute } from "./index/admin.users";

export const adminRoute = new Elysia({ prefix: "/admin" })
  .use(adminMeRoute)
  .use(adminPerformanceRoute)
  .use(adminAccreditationRoute)
  .use(adminReportsRoute)
  .use(adminUsersRoute);
