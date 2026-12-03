import { t } from "elysia";

export const adminIdParams = t.Object({
  id: t.String({ minLength: 1 }),
});

export const adminListQuery = t.Object({
  status: t.Optional(
    t.Union([
      t.Literal("active"),
      t.Literal("suspended"),
      t.Literal("deactivated"),
    ]),
  ),
  search: t.Optional(t.String({ maxLength: 120 })),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 100 })),
  offset: t.Optional(t.Integer({ minimum: 0 })),
});

export const promotableBuyersQuery = t.Object({
  search: t.Optional(t.String({ maxLength: 120 })),
  limit: t.Optional(t.Integer({ minimum: 1, maximum: 50 })),
});

export const adminCreateBody = t.Object(
  {
    name: t.String({ minLength: 1, maxLength: 120 }),
    email: t.String({ format: "email", maxLength: 254 }),
    phone: t.Optional(t.Nullable(t.String({ maxLength: 32 }))),
    password: t.Optional(t.String({ minLength: 8, maxLength: 128 })),
    sendResetEmail: t.Optional(t.Boolean()),
  },
  { additionalProperties: false },
);

export const adminUpdateBody = t.Object(
  {
    name: t.Optional(t.String({ minLength: 1, maxLength: 120 })),
    phone: t.Optional(t.Nullable(t.String({ maxLength: 32 }))),
  },
  { additionalProperties: false },
);

export const adminStatusActionBody = t.Optional(
  t.Object(
    {
      reason: t.Optional(t.String({ maxLength: 500 })),
    },
    { additionalProperties: false },
  ),
);

export const adminPromoteBody = t.Object(
  {
    userId: t.Optional(t.String({ minLength: 1 })),
    email: t.Optional(t.String({ format: "email" })),
  },
  { additionalProperties: false },
);

export type AdminListQuery = typeof adminListQuery.static;
export type AdminCreateBody = typeof adminCreateBody.static;
export type AdminUpdateBody = typeof adminUpdateBody.static;
export type AdminPromoteBody = typeof adminPromoteBody.static;
