import Elysia from "elysia";
import { superAdminAdminsRoute } from "./index/super-admin.admins";
import { superAdminPermissionsRoute } from "./index/super-admin.permissions";
import { superAdminFeaturesRoute } from "./index/super-admin.features";
import { superAdminAuditRoute } from "./index/super-admin.audit";

export const superAdminRoute = new Elysia({ prefix: "/super-admin" })
  .use(superAdminAdminsRoute)
  .use(superAdminPermissionsRoute)
  .use(superAdminFeaturesRoute)
  .use(superAdminAuditRoute);
