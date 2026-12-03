import { t } from "elysia";

export const accreditationListQuery = t.Object({
  status: t.Optional(
    t.Union([
      t.Literal("pending"),
      t.Literal("approved"),
      t.Literal("rejected"),
    ]),
  ),
  targetRole: t.Optional(
    t.Union([t.Literal("buyer"), t.Literal("seller")]),
  ),
  search: t.Optional(t.String({ maxLength: 120 })),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});

export const accreditationIdParams = t.Object({
  id: t.String({ format: "uuid" }),
});

export const accreditationDocParams = t.Object({
  id: t.String({ format: "uuid" }),
  docId: t.String({ format: "uuid" }),
});

export const accreditationApproveBody = t.Optional(
  t.Object(
    {
      reviewNote: t.Optional(t.String({ maxLength: 1000 })),
    },
    { additionalProperties: false },
  ),
);

export const accreditationRejectBody = t.Object(
  {
    reviewNote: t.String({ minLength: 10, maxLength: 1000 }),
  },
  { additionalProperties: false },
);

export type AccreditationListQuery = typeof accreditationListQuery.static;
