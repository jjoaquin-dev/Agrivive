import { asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../../db";
import {
  order_report_evidence,
  order_reports,
  orders,
  user,
} from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { createPrivateDownloadUrl } from "../../../utils/s3/private-download";

export async function getAdminReport(reportId: string) {
  const reporter = alias(user, "reporter");
  const subject = alias(user, "subject");
  const reviewer = alias(user, "reviewer");

  const [report] = await db
    .select({
      id: order_reports.id,
      orderId: order_reports.orderId,
      reason: order_reports.reason,
      details: order_reports.details,
      status: order_reports.status,
      resolution: order_reports.resolution,
      adminNotes: order_reports.adminNotes,
      assignedAdminId: order_reports.assignedAdminId,
      reviewedBy: order_reports.reviewedBy,
      reviewerName: reviewer.name,
      reviewedAt: order_reports.reviewedAt,
      resolvedAt: order_reports.resolvedAt,
      createdAt: order_reports.createdAt,
      updatedAt: order_reports.updatedAt,
      orderStatus: orders.status,
      orderTotalAmount: orders.totalAmount,
      orderCreatedAt: orders.createdAt,
      reporterId: order_reports.reporterId,
      reporterName: reporter.name,
      reporterEmail: reporter.email,
      reporterRoles: reporter.role,
      subjectId: order_reports.subjectId,
      subjectName: subject.name,
      subjectEmail: subject.email,
      subjectRoles: subject.role,
      subjectAccountStatus: subject.accountStatus,
    })
    .from(order_reports)
    .innerJoin(orders, eq(order_reports.orderId, orders.id))
    .innerJoin(reporter, eq(order_reports.reporterId, reporter.id))
    .innerJoin(subject, eq(order_reports.subjectId, subject.id))
    .leftJoin(reviewer, eq(order_reports.reviewedBy, reviewer.id))
    .where(eq(order_reports.id, reportId))
    .limit(1);

  if (!report) throw new OrderError(404, "Report not found.");

  const files = await db
    .select()
    .from(order_report_evidence)
    .where(eq(order_report_evidence.reportId, reportId))
    .orderBy(asc(order_report_evidence.createdAt));

  const evidence = await Promise.all(
    files.map(async (file) => ({
      id: file.id,
      contentType: file.contentType,
      sizeBytes: file.sizeBytes,
      createdAt: file.createdAt,
      downloadUrl: await createPrivateDownloadUrl(file.objectKey, 300),
    })),
  );

  return {
    report: {
      ...report,
      evidence,
    },
  };
}
