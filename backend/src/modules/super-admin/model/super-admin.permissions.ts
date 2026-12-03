import { t } from "elysia";

export const adminPermissionLiteral = t.Union([
  t.Literal("accreditation.review"),
  t.Literal("reports.manage"),
  t.Literal("users.warn"),
  t.Literal("users.suspend"),
  t.Literal("users.block"),
]);

export const adminPermissionsBody = t.Object(
  {
    permissions: t.Array(adminPermissionLiteral, { maxItems: 5 }),
  },
  { additionalProperties: false },
);

export type AdminPermissionsBody = typeof adminPermissionsBody.static;
