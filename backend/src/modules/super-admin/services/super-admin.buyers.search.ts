import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../../../db";
import { user } from "../../../db/schema";

export async function searchPromotableBuyers(search?: string, limit = 20) {
  const trimmed = search?.trim();
  const filters = [
    eq(user.accountStatus, "active"),
    eq(user.isActive, true),
    sql`'buyer'::"role" = ANY(${user.role})`,
    sql`cardinality(${user.role}) = 1`,
  ];

  if (trimmed) {
    const pattern = `%${trimmed}%`;
    filters.push(or(ilike(user.name, pattern), ilike(user.email, pattern))!);
  }

  const buyers = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(and(...filters))
    .orderBy(desc(user.createdAt))
    .limit(limit);

  return { buyers };
}
