import { t } from "elysia";

export const documentUploadBody = t.Object({
  file: t.File({ maxSize: "5m" }),
  purpose: t.Union([
    t.Literal("accreditation_id"),
    t.Literal("accreditation_business_permit"),
  ]),
});

export const documentIdParams = t.Object({
  id: t.String({ format: "uuid" }),
});

export type DocumentPurpose = "accreditation_id" | "accreditation_business_permit";
