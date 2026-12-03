import { t } from "elysia";

export const auditLogsQuery = t.Object({
  actorId: t.Optional(t.String({ maxLength: 120 })),
  action: t.Optional(t.String({ maxLength: 120 })),
  targetType: t.Optional(
    t.Union([
      t.Literal("admin"),
      t.Literal("user"),
      t.Literal("accreditation_application"),
      t.Literal("report"),
      t.Literal("feature_flag"),
    ]),
  ),
  targetId: t.Optional(t.String({ maxLength: 120 })),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});

export type AuditLogsQuery = typeof auditLogsQuery.static;
