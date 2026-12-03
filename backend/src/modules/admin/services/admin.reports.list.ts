import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../../db";
import { order_reports, user } from "../../../db/schema";
import type { AdminReportListQuery } from "../model/admin.reports";

export async function listAdminReports(query: AdminReportListQuery) {
  const limit = query.limit ?? 25;
  const offset = query.offset ?? 0;
  const search = query.search?.trim();

  const reporter = alias(user, "reporter");
  const subject = alias(user, "subject");

  const filters = [];
  if (query.status) filters.push(eq(order_reports.status, query.status));
  if (query.reason?.trim()) filters.push(eq(order_reports.reason, query.reason.trim()));
  if (query.subjectId?.trim()) filters.push(eq(order_reports.subjectId, query.subjectId.trim()));
  if (query.reporterId?.trim()) filters.push(eq(order_reports.reporterId, query.reporterId.trim()));
  if (search) {
    const pattern = `%${search}%`;
    filters.push(
      or(
        ilike(subject.name, pattern),
        ilike(subject.email, pattern),
        ilike(reporter.name, pattern),
        ilike(order_reports.details, pattern),
      )!,
    );
  }

  const whereClause = filters.length ? and(...filters) : undefined;

  const [rows, totalRow] = await Promise.all([
    db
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
        reviewedAt: order_reports.reviewedAt,
        resolvedAt: order_reports.resolvedAt,
        createdAt: order_reports.createdAt,
        reporterId: order_reports.reporterId,
        reporterName: reporter.name,
        reporterEmail: reporter.email,
        subjectId: order_reports.subjectId,
        subjectName: subject.name,
        subjectEmail: subject.email,
        subjectStatus: subject.accountStatus,
        subjectRoles: subject.role,
      })
      .from(order_reports)
      .innerJoin(reporter, eq(order_reports.reporterId, reporter.id))
      .innerJoin(subject, eq(order_reports.subjectId, subject.id))
      .where(whereClause)
      .orderBy(desc(order_reports.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(order_reports)
      .innerJoin(reporter, eq(order_reports.reporterId, reporter.id))
      .innerJoin(subject, eq(order_reports.subjectId, subject.id))
      .where(whereClause),
  ]);

  return {
    reports: rows,
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
