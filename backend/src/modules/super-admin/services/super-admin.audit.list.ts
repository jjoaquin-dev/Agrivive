import { and, count, desc, eq, ilike } from "drizzle-orm";
import { db } from "../../../db";
import { audit_logs, user } from "../../../db/schema";
import type { AuditLogsQuery } from "../model/super-admin.audit";

export async function listSystemAuditLogs(query: AuditLogsQuery) {
  const limit = query.limit ?? 50;
  const offset = query.offset ?? 0;

  const filters = [];
  if (query.actorId?.trim()) filters.push(eq(audit_logs.actorId, query.actorId.trim()));
  if (query.action?.trim()) filters.push(ilike(audit_logs.action, `%${query.action.trim()}%`));
  if (query.targetType) filters.push(eq(audit_logs.targetType, query.targetType));
  if (query.targetId?.trim()) filters.push(eq(audit_logs.targetId, query.targetId.trim()));

  const whereClause = filters.length ? and(...filters) : undefined;

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: audit_logs.id,
        actorId: audit_logs.actorId,
        actorName: user.name,
        actorEmail: user.email,
        actorRole: audit_logs.actorRole,
        action: audit_logs.action,
        targetType: audit_logs.targetType,
        targetId: audit_logs.targetId,
        metadata: audit_logs.metadata,
        ipAddress: audit_logs.ipAddress,
        userAgent: audit_logs.userAgent,
        createdAt: audit_logs.createdAt,
      })
      .from(audit_logs)
      .leftJoin(user, eq(audit_logs.actorId, user.id))
      .where(whereClause)
      .orderBy(desc(audit_logs.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(audit_logs).where(whereClause),
  ]);

  return {
    logs: rows,
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
