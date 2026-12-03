import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../../db";
import {
  accreditation_application_documents,
  accreditation_applications,
  user,
  user_documents,
} from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";

export async function getAccreditationApplication(applicationId: string) {
  const reviewer = alias(user, "reviewer");

  const [application] = await db
    .select({
      id: accreditation_applications.id,
      applicantId: accreditation_applications.applicantId,
      applicantName: user.name,
      applicantEmail: user.email,
      applicantPhone: user.phone,
      applicantAccountStatus: user.accountStatus,
      applicantRoles: user.role,
      targetRole: accreditation_applications.targetRole,
      status: accreditation_applications.status,
      notes: accreditation_applications.notes,
      reviewNote: accreditation_applications.reviewNote,
      reviewedBy: accreditation_applications.reviewedBy,
      reviewerName: reviewer.name,
      reviewedAt: accreditation_applications.reviewedAt,
      createdAt: accreditation_applications.createdAt,
      updatedAt: accreditation_applications.updatedAt,
    })
    .from(accreditation_applications)
    .innerJoin(user, eq(accreditation_applications.applicantId, user.id))
    .leftJoin(reviewer, eq(accreditation_applications.reviewedBy, reviewer.id))
    .where(eq(accreditation_applications.id, applicationId))
    .limit(1);

  if (!application) throw new OrderError(404, "Accreditation application not found.");

  const documents = await db
    .select({
      linkId: accreditation_application_documents.id,
      documentId: user_documents.id,
      label: accreditation_application_documents.label,
      purpose: user_documents.purpose,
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
    .where(eq(accreditation_application_documents.applicationId, applicationId));

  return {
    application: {
      ...application,
      documents,
    },
  };
}
