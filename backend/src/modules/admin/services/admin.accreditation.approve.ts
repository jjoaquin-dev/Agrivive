import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { accreditation_applications, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { resolveActorAdminRole } from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import { sendEmail } from "../../../utils/email";

export async function approveAccreditationApplication(
  actorId: string,
  actorRoles: readonly string[],
  applicationId: string,
  reviewNote?: string,
  headers?: Headers,
) {
  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);
  const cleanNote = reviewNote?.trim() || null;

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
        role: user.role,
        accountStatus: user.accountStatus,
      })
      .from(user)
      .where(eq(user.id, appRow.applicantId))
      .for("update")
      .limit(1);

    if (!applicant) throw new OrderError(404, "Applicant account not found.");
    const roles = applicant.role ?? [];
    if (roles.includes("admin") || roles.includes("super_admin")) {
      throw new OrderError(403, "Administrator accounts do not undergo accreditation.");
    }

    const now = new Date();
    const [updatedApp] = await tx
      .update(accreditation_applications)
      .set({
        status: "approved",
        reviewNote: cleanNote,
        reviewedBy: actorId,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(eq(accreditation_applications.id, applicationId))
      .returning();

    const updatedRoles = roles.includes(appRow.targetRole)
      ? roles
      : [...roles, appRow.targetRole];

    await tx
      .update(user)
      .set({
        role: updatedRoles as ("buyer" | "seller")[],
        accountStatus: "active",
        isActive: true,
        emailVerified: true,
        statusReason: null,
        updatedAt: now,
      })
      .where(eq(user.id, applicant.id));

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "accreditation.approve",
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
      "Your Agrivive account is approved",
      `Hello ${result.applicant.name || "there"},\n\nYour ${result.updatedApp?.targetRole || ""} accreditation application has been approved. You can now sign in and use Agrivive.${cleanNote ? `\n\nReviewer note: ${cleanNote}` : ""}`,
      `accreditation-approved:${applicationId}`,
    );
  } catch (err) {
    console.warn("Could not send accreditation approval email", err);
  }

  return { application: result.updatedApp };
}
