import { desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import { user_documents } from "../../../db/schema";

export async function listUserDocuments(userId: string) {
  const docs = await db
    .select({
      id: user_documents.id,
      purpose: user_documents.purpose,
      fileName: user_documents.fileName,
      contentType: user_documents.contentType,
      sizeBytes: user_documents.sizeBytes,
      createdAt: user_documents.createdAt,
    })
    .from(user_documents)
    .where(eq(user_documents.ownerId, userId))
    .orderBy(desc(user_documents.createdAt));

  return { documents: docs };
}
