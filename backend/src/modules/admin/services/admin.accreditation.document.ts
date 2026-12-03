import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import {
  accreditation_application_documents,
  user_documents,
} from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";

export async function getAccreditationApplicationDocument(
  applicationId: string,
  documentId: string,
) {
  const [attached] = await db
    .select({
      documentId: user_documents.id,
      label: accreditation_application_documents.label,
      purpose: user_documents.purpose,
      fileName: user_documents.fileName,
      contentType: user_documents.contentType,
      sizeBytes: user_documents.sizeBytes,
      objectKey: user_documents.objectKey,
      createdAt: user_documents.createdAt,
    })
    .from(accreditation_application_documents)
    .innerJoin(
      user_documents,
      eq(accreditation_application_documents.documentId, user_documents.id),
    )
    .where(
      and(
        eq(accreditation_application_documents.applicationId, applicationId),
        eq(accreditation_application_documents.documentId, documentId),
      ),
    )
    .limit(1);

  if (!attached) {
    throw new OrderError(404, "Document is not attached to this accreditation application.");
  }

  return {
    documentId: attached.documentId,
    label: attached.label,
    purpose: attached.purpose,
    fileName: attached.fileName,
    contentType: attached.contentType,
    sizeBytes: attached.sizeBytes,
    createdAt: attached.createdAt,
    downloadUrl: await createPrivateDownloadUrl(attached.objectKey, 300),
  };
}
