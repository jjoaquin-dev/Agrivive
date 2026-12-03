import { t } from "elysia";

export const accreditationDocumentInput = t.Object({
  documentId: t.String({ format: "uuid" }),
  label: t.Union([
    t.Literal("government_id"),
    t.Literal("business_permit"),
    t.Literal("supporting_id"),
  ]),
});

export const accreditationSubmitBody = t.Object(
  {
    targetRole: t.Optional(t.Union([t.Literal("buyer"), t.Literal("seller")])),
    notes: t.Optional(t.String({ maxLength: 1000 })),
    documents: t.Array(accreditationDocumentInput, { minItems: 1, maxItems: 5 }),
  },
  { additionalProperties: false },
);

export type AccreditationSubmitBody = typeof accreditationSubmitBody.static;

export const accreditationOtpVerifyBody = t.Object(
  {
    otp: t.String({ minLength: 6, maxLength: 6 }),
  },
  { additionalProperties: false },
);

export type AccreditationOtpVerifyBody = typeof accreditationOtpVerifyBody.static;
