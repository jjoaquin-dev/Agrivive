import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { accreditation_applications, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { resolveActorAdminRole } from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import { sendEmail } from "../../../utils/email";

export async function rejectAccreditationApplication(
  actorId: string,
  actorRoles: readonly string[],
  applicationId: string,
  reviewNote: string,
  headers?: Headers,
) {
  const cleanNote = reviewNote.trim();
  if (cleanNote.length < 10) {
    throw new OrderError(400, "Provide a clear rejection note of at least 10 characters.");
  }

  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);

  const result = await db.transaction(async (tx) => {
    const [appRow] = await tx
      .select()
      .from(accreditation_applications)
      .where(eq(accreditation_applications.id, applicationId))
      .for("update")
      .limit(1);

    if (!appRow) throw new OrderError(404, "Accreditation application not found.");
    if (appRow.status !== "pending") {
      throw new OrderError(409, `Application has already been ${appRow.status}.`);
    }

    const [applicant] = await tx
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        accountStatus: user.accountStatus,
      })
      .from(user)
      .where(eq(user.id, appRow.applicantId))
      .for("update")
      .limit(1);

    if (!applicant) throw new OrderError(404, "Applicant account not found.");

    const now = new Date();
    const [updatedApp] = await tx
      .update(accreditation_applications)
      .set({
        status: "rejected",
        reviewNote: cleanNote,
        reviewedBy: actorId,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(eq(accreditation_applications.id, applicationId))
      .returning();

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "accreditation.reject",
      targetType: "accreditation_application",
      targetId: applicationId,
      metadata: {
        applicantId: applicant.id,
        targetRole: appRow.targetRole,
        reviewNote: cleanNote,
      },
      ...meta,
    });

    return { updatedApp, applicant };
  });

  forgetUserStatus(result.applicant.id);

  try {
    await sendEmail(
      result.applicant.email,
      "Update on your Agrivive accreditation application",
      `Hello ${result.applicant.name || "there"},\n\nYour accreditation application needs changes before we can approve it.\n\nReason: ${cleanNote}\n\nYou can sign in to Agrivive to upload updated documents and submit a new application.`,
      `accreditation-rejected:${applicationId}`,
    );
  } catch (err) {
    console.warn("Could not send accreditation rejection email", err);
  }

  return { application: result.updatedApp };
}
