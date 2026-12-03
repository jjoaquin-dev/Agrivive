import { t } from "elysia";

export const adminReportStatusLiteral = t.Union([
  t.Literal("submitted"),
  t.Literal("pending_corroboration"),
  t.Literal("in_review"),
  t.Literal("confirmed"),
  t.Literal("rejected"),
  t.Literal("resolved"),
  t.Literal("dismissed"),
  t.Literal("disputed"),
  t.Literal("overturned"),
]);

export const adminReportListQuery = t.Object({
  status: t.Optional(adminReportStatusLiteral),
  reason: t.Optional(t.String({ maxLength: 80 })),
  subjectId: t.Optional(t.String({ maxLength: 120 })),
  reporterId: t.Optional(t.String({ maxLength: 120 })),
  search: t.Optional(t.String({ maxLength: 120 })),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});

export const adminReportIdParams = t.Object({
  id: t.String({ format: "uuid" }),
});

export const adminReportStatusBody = t.Object(
  {
    status: t.Union([
      t.Literal("submitted"),
      t.Literal("pending_corroboration"),
      t.Literal("in_review"),
      t.Literal("confirmed"),
      t.Literal("rejected"),
      t.Literal("resolved"),
      t.Literal("dismissed"),
    ]),
    adminNotes: t.Optional(t.String({ maxLength: 2000 })),
    resolution: t.Optional(t.String({ maxLength: 500 })),
  },
  { additionalProperties: false },
);

export type AdminReportListQuery = typeof adminReportListQuery.static;
export type AdminReportStatusBody = typeof adminReportStatusBody.static;
