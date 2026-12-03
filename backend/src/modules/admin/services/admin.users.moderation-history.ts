import { count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../../db";
import { user, user_moderation_history } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { assertTargetIsBuyerOrSeller } from "../../../utils/admin-access";
import type { AccountStatus } from "../../../utils/admin-permissions";

export async function listUserModerationHistory(
  targetUserId: string,
  limit = 25,
  offset = 0,
) {
  const [targetRow] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      accountStatus: user.accountStatus,
      suspendedUntil: user.suspendedUntil,
      statusReason: user.statusReason,
      isActive: user.isActive,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .where(eq(user.id, targetUserId))
    .limit(1);

  if (!targetRow) throw new OrderError(404, "User account not found.");
  assertTargetIsBuyerOrSeller({
    ...targetRow,
    role: targetRow.role ?? [],
    accountStatus: targetRow.accountStatus as AccountStatus,
  });

  const actor = alias(user, "actor");

  const [rows, totalRow] = await Promise.all([
    db
      .select({
        id: user_moderation_history.id,
        action: user_moderation_history.action,
        reportId: user_moderation_history.reportId,
        reason: user_moderation_history.reason,
        durationHours: user_moderation_history.durationHours,
        expiresAt: user_moderation_history.expiresAt,
        previousStatus: user_moderation_history.previousStatus,
        newStatus: user_moderation_history.newStatus,
        actorId: user_moderation_history.actorId,
        actorName: actor.name,
        actorRole: actor.role,
        createdAt: user_moderation_history.createdAt,
      })
      .from(user_moderation_history)
      .leftJoin(actor, eq(user_moderation_history.actorId, actor.id))
      .where(eq(user_moderation_history.targetUserId, targetUserId))
      .orderBy(desc(user_moderation_history.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(user_moderation_history)
      .where(eq(user_moderation_history.targetUserId, targetUserId)),
  ]);

  return {
    history: rows,
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
