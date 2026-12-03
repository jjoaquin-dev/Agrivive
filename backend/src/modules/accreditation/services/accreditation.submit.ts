import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../../db";
import {
  accreditation_application_documents,
  accreditation_applications,
  user,
  user_documents,
} from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import type { AccreditationSubmitBody } from "../model/accreditation";

export async function submitAccreditationApplication(
  userId: string,
  input: AccreditationSubmitBody,
) {
  const hasGovId = input.documents.some((doc) => doc.label === "government_id");
  if (!hasGovId) {
    throw new OrderError(400, "Include at least one government_id document in your application.");
  }

  const uniqueDocIds = [...new Set(input.documents.map((doc) => doc.documentId))];
  if (uniqueDocIds.length !== input.documents.length) {
    throw new OrderError(400, "Duplicate document IDs are not allowed in the same application.");
  }

  return db.transaction(async (tx) => {
    const [account] = await tx
      .select({
        id: user.id,
        role: user.role,
        accountStatus: user.accountStatus,
      })
      .from(user)
      .where(eq(user.id, userId))
      .for("update")
      .limit(1);

    if (!account) throw new OrderError(404, "Account not found.");
    const roles = account.role ?? [];
    const targetRole: "buyer" | "seller" =
      input.targetRole ?? (roles.includes("seller") ? "seller" : "buyer");

    if (!roles.includes(targetRole)) {
      throw new OrderError(403, `Your account is not registered as a ${targetRole}.`);
    }

    const [existingPending] = await tx
      .select({ id: accreditation_applications.id })
      .from(accreditation_applications)
      .where(
        and(
          eq(accreditation_applications.applicantId, userId),
          eq(accreditation_applications.targetRole, targetRole),
          eq(accreditation_applications.status, "pending"),
        ),
      )
      .limit(1);

    if (existingPending) {
      throw new OrderError(409, "You already have a pending accreditation application under review.");
    }

    if (account.accountStatus === "active") {
      const [alreadyApproved] = await tx
        .select({ id: accreditation_applications.id })
        .from(accreditation_applications)
        .where(
          and(
            eq(accreditation_applications.applicantId, userId),
            eq(accreditation_applications.targetRole, targetRole),
            eq(accreditation_applications.status, "approved"),
          ),
        )
        .limit(1);
      if (alreadyApproved) {
        throw new OrderError(409, "Your accreditation is already approved.");
      }
    }

    const ownedDocs = await tx
      .select({ id: user_documents.id })
      .from(user_documents)
      .where(and(eq(user_documents.ownerId, userId), inArray(user_documents.id, uniqueDocIds)));

    if (ownedDocs.length !== uniqueDocIds.length) {
      throw new OrderError(403, "One or more selected documents do not belong to your account.");
    }

    const [application] = await tx
      .insert(accreditation_applications)
      .values({
        applicantId: userId,
        targetRole,
        status: "pending",
        notes: input.notes?.trim() || null,
      })
      .returning();

    if (!application) throw new Error("Could not create accreditation application.");

    await tx.insert(accreditation_application_documents).values(
      input.documents.map((doc) => ({
        applicationId: application.id,
        documentId: doc.documentId,
        label: doc.label,
      })),
    );

    return {
      application: {
        id: application.id,
        targetRole: application.targetRole,
        status: application.status,
        notes: application.notes,
        createdAt: application.createdAt,
      },
    };
  });
}
