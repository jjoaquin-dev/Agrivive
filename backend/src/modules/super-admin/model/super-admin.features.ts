import { t } from "elysia";

export const featureFlagParams = t.Object({
  key: t.String({ minLength: 1, maxLength: 64 }),
});

export const featureFlagToggleBody = t.Object(
  {
    enabled: t.Boolean(),
  },
  { additionalProperties: false },
);
