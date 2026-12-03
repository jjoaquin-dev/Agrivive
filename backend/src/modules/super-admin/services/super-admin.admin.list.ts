import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions, user } from "../../../db/schema";
import type { AdminListQuery } from "../model/super-admin.admins";

export async function listAdminAccounts(query: AdminListQuery) {
  const limit = query.limit ?? 25;
  const offset = query.offset ?? 0;
  const search = query.search?.trim();

  const filters = [
    sql`'admin'::"role" = ANY(${user.role})`,
    sql`NOT ('super_admin'::"role" = ANY(${user.role}))`,
  ];

  if (query.status) {
    filters.push(eq(user.accountStatus, query.status));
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
        accountStatus: user.accountStatus,
        isActive: user.isActive,
        lastActiveAt: user.lastActiveAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(whereClause)
      .orderBy(desc(user.createdAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(user).where(whereClause),
  ]);

  const adminIds = rows.map((row) => row.id);
  const permRows = adminIds.length
    ? await db
        .select({
          adminId: admin_permissions.adminId,
          permission: admin_permissions.permission,
        })
        .from(admin_permissions)
        .where(inArray(admin_permissions.adminId, adminIds))
    : [];

  const permByAdmin = new Map<string, string[]>();
  for (const row of permRows) {
    const list = permByAdmin.get(row.adminId) ?? [];
    list.push(row.permission);
    permByAdmin.set(row.adminId, list);
  }

  return {
    admins: rows.map((row) => ({
      ...row,
      permissions: permByAdmin.get(row.id) ?? [],
    })),
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
