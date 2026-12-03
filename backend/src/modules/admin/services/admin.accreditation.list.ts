import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "../../../db";
import { accreditation_applications, user } from "../../../db/schema";
import type { AccreditationListQuery } from "../model/admin.accreditation";

export async function listAccreditationApplications(query: AccreditationListQuery) {
  const limit = query.limit ?? 25;
  const offset = query.offset ?? 0;
  const search = query.search?.trim();

  const filters = [];
  if (query.status) filters.push(eq(accreditation_applications.status, query.status));
  if (query.targetRole) filters.push(eq(accreditation_applications.targetRole, query.targetRole));
  if (search) {
    const pattern = `%${search}%`;
    filters.push(or(ilike(user.name, pattern), ilike(user.email, pattern))!);
  }

  const whereClause = filters.length ? and(...filters) : undefined;

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: accreditation_applications.id,
        applicantId: accreditation_applications.applicantId,
        applicantName: user.name,
        applicantEmail: user.email,
        applicantPhone: user.phone,
        applicantStatus: user.accountStatus,
        targetRole: accreditation_applications.targetRole,
        status: accreditation_applications.status,
        notes: accreditation_applications.notes,
        reviewNote: accreditation_applications.reviewNote,
        reviewedBy: accreditation_applications.reviewedBy,
        reviewedAt: accreditation_applications.reviewedAt,
        createdAt: accreditation_applications.createdAt,
      })
      .from(accreditation_applications)
      .innerJoin(user, eq(accreditation_applications.applicantId, user.id))
      .where(whereClause)
      .orderBy(desc(accreditation_applications.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(accreditation_applications)
      .innerJoin(user, eq(accreditation_applications.applicantId, user.id))
      .where(whereClause),
  ]);

  return {
    applications: rows,
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
