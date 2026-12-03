import { t } from "elysia";

export const adminUserListQuery = t.Object({
  role: t.Optional(t.Union([t.Literal("buyer"), t.Literal("seller")])),
  accountStatus: t.Optional(
    t.Union([
      t.Literal("active"),
      t.Literal("pending_accreditation"),
      t.Literal("suspended"),
      t.Literal("blocked"),
      t.Literal("deactivated"),
    ]),
  ),
  hasInReviewReport: t.Optional(t.BooleanString()),
  search: t.Optional(t.String({ maxLength: 120 })),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});

export const adminUserIdParams = t.Object({
  id: t.String({ minLength: 1 }),
});

export const adminModerationHistoryQuery = t.Object({
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});

export const adminWarnBody = t.Object(
  {
    reason: t.String({ minLength: 10, maxLength: 1000 }),
    reportId: t.Optional(t.String({ format: "uuid" })),
  },
  { additionalProperties: false },
);

export const adminSuspendBody = t.Object(
  {
    durationHours: t.Integer({ minimum: 1, maximum: 2160 }),
    reason: t.String({ minLength: 10, maxLength: 1000 }),
    reportId: t.Optional(t.String({ format: "uuid" })),
  },
  { additionalProperties: false },
);

export const adminLiftSuspensionBody = t.Object(
  {
    reason: t.String({ minLength: 5, maxLength: 1000 }),
  },
  { additionalProperties: false },
);

export const adminBlockOrDeactivateBody = t.Object(
  {
    reason: t.String({ minLength: 10, maxLength: 1000 }),
    reportId: t.Optional(t.String({ format: "uuid" })),
  },
  { additionalProperties: false },
);

export const adminLiftBlockBody = t.Object(
  {
    reason: t.String({ minLength: 5, maxLength: 1000 }),
  },
  { additionalProperties: false },
);

export type AdminUserListQuery = typeof adminUserListQuery.static;
export type AdminWarnBody = typeof adminWarnBody.static;
export type AdminSuspendBody = typeof adminSuspendBody.static;
export type AdminBlockOrDeactivateBody = typeof adminBlockOrDeactivateBody.static;
