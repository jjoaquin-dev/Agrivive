import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { order_reports } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { resolveActorAdminRole } from "../../../utils/admin-access";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminReportStatusBody } from "../model/admin.reports";

const terminalStatuses = new Set(["confirmed", "rejected", "resolved", "dismissed"]);

export async function updateAdminReportStatus(
  actorId: string,
  actorRoles: readonly string[],
  reportId: string,
  input: AdminReportStatusBody,
  headers?: Headers,
) {
  const actorRole = resolveActorAdminRole(actorRoles);
  const meta = readRequestMeta(headers);

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(order_reports)
      .where(eq(order_reports.id, reportId))
      .for("update")
      .limit(1);

    if (!existing) throw new OrderError(404, "Report not found.");

    const now = new Date();
    const isTerminal = terminalStatuses.has(input.status);
    const nextNotes =
      input.adminNotes !== undefined ? input.adminNotes.trim() || null : existing.adminNotes;
    const nextResolution =
      input.resolution !== undefined ? input.resolution.trim() || null : existing.resolution;

    const [updated] = await tx
      .update(order_reports)
      .set({
        status: input.status,
        adminNotes: nextNotes,
        resolution: nextResolution,
        assignedAdminId: input.status === "in_review" ? actorId : existing.assignedAdminId,
        reviewedBy: actorId,
        reviewedAt: now,
        resolvedAt: isTerminal ? now : null,
        updatedAt: now,
      })
      .where(eq(order_reports.id, reportId))
      .returning();

    await writeAuditLog(tx, {
      actorId,
      actorRole,
      action: "report.status.update",
      targetType: "report",
      targetId: reportId,
      metadata: {
        subjectId: existing.subjectId,
        previousStatus: existing.status,
        newStatus: input.status,
        resolution: nextResolution,
      },
      ...meta,
    });

    return { report: updated };
  });
}
