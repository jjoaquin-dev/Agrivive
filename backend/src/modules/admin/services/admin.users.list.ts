import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "../../../db";
import { order_reports, user } from "../../../db/schema";
import type { AdminUserListQuery } from "../model/admin.users";

export async function listModeratableUsers(query: AdminUserListQuery) {
  const limit = query.limit ?? 25;
  const offset = query.offset ?? 0;
  const search = query.search?.trim();

  const filters = [
    sql`NOT ('admin'::"role" = ANY(${user.role}) OR 'super_admin'::"role" = ANY(${user.role}))`,
    sql`('buyer'::"role" = ANY(${user.role}) OR 'seller'::"role" = ANY(${user.role}))`,
  ];

  if (query.role === "buyer") {
    filters.push(sql`'buyer'::"role" = ANY(${user.role})`);
  } else if (query.role === "seller") {
    filters.push(sql`'seller'::"role" = ANY(${user.role})`);
  }

  if (query.accountStatus) {
    filters.push(eq(user.accountStatus, query.accountStatus));
  }

  if (query.hasInReviewReport === true) {
    filters.push(
      sql`EXISTS (SELECT 1 FROM "order_reports" r WHERE r."subject_id" = ${user.id} AND r."status" = 'in_review')`,
    );
  }

  if (search) {
    const pattern = `%${search}%`;
    filters.push(or(ilike(user.name, pattern), ilike(user.email, pattern), ilike(user.phone, pattern))!);
  }

  const whereClause = and(...filters);

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: user.role,
        accountStatus: user.accountStatus,
        suspendedUntil: user.suspendedUntil,
        statusReason: user.statusReason,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        lastActiveAt: user.lastActiveAt,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(whereClause)
      .orderBy(desc(user.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(user).where(whereClause),
  ]);

  const userIds = rows.map((row) => row.id);
  const inReviewCounts = userIds.length
    ? await db
        .select({
          subjectId: order_reports.subjectId,
          count: count(),
        })
        .from(order_reports)
        .where(
          and(
            inArray(order_reports.subjectId, userIds),
            eq(order_reports.status, "in_review"),
          ),
        )
        .groupBy(order_reports.subjectId)
    : [];

  const inReviewMap = new Map(inReviewCounts.map((r) => [r.subjectId, Number(r.count)]));

  return {
    users: rows.map((row) => ({
      ...row,
      inReviewReportCount: inReviewMap.get(row.id) ?? 0,
    })),
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
