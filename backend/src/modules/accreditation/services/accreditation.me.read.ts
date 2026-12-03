import { desc, eq } from "drizzle-orm";
import { db } from "../../../db";
import {
  accreditation_application_documents,
  accreditation_applications,
  user,
  user_documents,
} from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { isFeatureEnabled } from "../../../utils/feature-flags";

export async function readMyAccreditation(userId: string) {
  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus,
      isActive: user.isActive,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!account) throw new OrderError(404, "Account not found.");

  const [featureEnabled, applications, myDocuments] = await Promise.all([
    isFeatureEnabled("accreditation"),
    db
      .select()
      .from(accreditation_applications)
      .where(eq(accreditation_applications.applicantId, userId))
      .orderBy(desc(accreditation_applications.createdAt))
      .limit(5),
    db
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
      .orderBy(desc(user_documents.createdAt)),
  ]);

  const latest = applications[0] ?? null;
  let attachedDocuments: {
    id: string;
    documentId: string;
    label: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
    createdAt: Date;
  }[] = [];

  if (latest) {
    attachedDocuments = await db
      .select({
        id: accreditation_application_documents.id,
        documentId: accreditation_application_documents.documentId,
        label: accreditation_application_documents.label,
        fileName: user_documents.fileName,
        contentType: user_documents.contentType,
        sizeBytes: user_documents.sizeBytes,
        createdAt: user_documents.createdAt,
      })
      .from(accreditation_application_documents)
      .innerJoin(
        user_documents,
        eq(accreditation_application_documents.documentId, user_documents.id),
      )
      .where(eq(accreditation_application_documents.applicationId, latest.id));
  }

  return {
    featureEnabled,
    account: {
      id: account.id,
      name: account.name,
      email: account.email,
      roles: account.role ?? [],
      accountStatus: account.accountStatus,
      isActive: account.isActive,
    },
    latestApplication: latest
      ? {
          id: latest.id,
          targetRole: latest.targetRole,
          status: latest.status,
          notes: latest.notes,
          reviewNote: latest.reviewNote,
          reviewedAt: latest.reviewedAt,
          createdAt: latest.createdAt,
          documents: attachedDocuments,
        }
      : null,
    availableDocuments: myDocuments,
  };
}
