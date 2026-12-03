import { count, eq } from "drizzle-orm";
import { db } from "../../../db";
import { user_documents } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { uploadPrivateObject } from "../../../utils/s3/private-upload";
import type { DocumentPurpose } from "../model/documents";

type AllowedDocumentType = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

const allowedTypes = new Set<AllowedDocumentType>([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_DOCUMENTS_PER_USER = 15;
const MIME_ALIASES: Record<string, AllowedDocumentType> = {
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/png": "image/png",
  "image/x-png": "image/png",
  "image/webp": "image/webp",
  "application/pdf": "application/pdf",
  "application/x-pdf": "application/pdf",
};

function detectDocumentType(buffer: Buffer): AllowedDocumentType | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return "image/png";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  if (buffer.length >= 4 && buffer.toString("ascii", 0, 4) === "%PDF") {
    return "application/pdf";
  }
  return null;
}

export async function uploadUserDocument(
  userId: string,
  purpose: DocumentPurpose,
  file: File,
) {
  if (!file || file.size <= 0 || file.size > 5 * 1024 * 1024) {
    throw new OrderError(400, "Upload a JPG, PNG, WebP, or PDF file under 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedType = detectDocumentType(buffer);
  if (!detectedType) {
    throw new OrderError(400, "Unsupported format. Upload a JPG, PNG, WebP, or PDF file under 5 MB.");
  }

  const rawDeclared = (file.type || "").split(";")[0]?.trim().toLowerCase() ?? "";
  const declaredAlias = MIME_ALIASES[rawDeclared];
  if (rawDeclared && allowedTypes.has(declaredAlias as AllowedDocumentType) && declaredAlias !== detectedType) {
    throw new OrderError(400, "The file content does not match its declared file type.");
  }

  const [existingTotal] = await db
    .select({ value: count() })
    .from(user_documents)
    .where(eq(user_documents.ownerId, userId));
  if (Number(existingTotal?.value ?? 0) >= MAX_DOCUMENTS_PER_USER) {
    throw new OrderError(409, "Maximum uploaded registration documents reached (15).");
  }

  const extension = detectedType === "application/pdf" ? "pdf" : detectedType.split("/")[1];
  const baseName = (file.name || `document.${extension}`).replace(/[^\w.\- ()]/g, "_").slice(0, 120);
  const safeName = /\.[a-z0-9]+$/i.test(baseName) ? baseName : `${baseName}.${extension}`;
  const key = `private-documents/${userId}/${crypto.randomUUID()}.${extension}`;

  await uploadPrivateObject({ buffer, key, contentType: detectedType });

  const [doc] = await db
    .insert(user_documents)
    .values({
      ownerId: userId,
      purpose,
      objectKey: key,
      fileName: safeName,
      contentType: detectedType,
      sizeBytes: file.size,
    })
    .returning({
      id: user_documents.id,
      purpose: user_documents.purpose,
      fileName: user_documents.fileName,
      contentType: user_documents.contentType,
      sizeBytes: user_documents.sizeBytes,
      createdAt: user_documents.createdAt,
    });

  return doc;
}
