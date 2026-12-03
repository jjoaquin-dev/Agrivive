import { and, eq } from "drizzle-orm";
import { db } from "../../../db";
import { user_documents } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";

export async function getUserDocumentDownload(userId: string, documentId: string) {
  const [doc] = await db
    .select()
    .from(user_documents)
    .where(and(eq(user_documents.id, documentId), eq(user_documents.ownerId, userId)))
    .limit(1);

  if (!doc) {
    throw new OrderError(404, "Document not found.");
  }

  return {
    id: doc.id,
    purpose: doc.purpose,
    fileName: doc.fileName,
    contentType: doc.contentType,
    sizeBytes: doc.sizeBytes,
    createdAt: doc.createdAt,
    downloadUrl: await createPrivateDownloadUrl(doc.objectKey, 300),
  };
}
