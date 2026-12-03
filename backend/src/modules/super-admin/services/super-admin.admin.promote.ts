import { and, eq, gt, inArray, isNull, or } from "drizzle-orm";
import { db } from "../../../db";
import { admin_permissions, trust_actions, user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { assertNotSelf, revokeUserSessions } from "../../../utils/admin-access";
import { forgetUserStatus } from "../../../utils/user-status-cache";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminPromoteBody } from "../model/super-admin.admins";

export async function promoteBuyerToAdmin(
  actorId: string,
  input: AdminPromoteBody,
  headers?: Headers,
) {
  const userId = input.userId?.trim();
  const email = input.email?.trim().toLowerCase();
  if (!userId && !email) {
    throw new OrderError(400, "Provide userId or email of the Buyer to promote.");
  }

  const meta = readRequestMeta(headers);

  const promoted = await db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
      })
      .from(user)
      .where(userId ? eq(user.id, userId) : eq(user.email, email!))
      .for("update")
      .limit(1);

    if (!target) throw new OrderError(404, "Buyer account not found.");
    assertNotSelf(actorId, target.id, "promote your own account");

    const roles = target.role ?? [];
    if (roles.includes("super_admin") || roles.includes("admin")) {
      throw new OrderError(409, "Account already has an administrator role.");
    }
    if (roles.includes("seller")) {
      throw new OrderError(403, "Sellers cannot be promoted to Admin.");
    }
    if (!roles.includes("buyer") || roles.length !== 1) {
      throw new OrderError(403, "Only standalone Buyer accounts can be promoted to Admin.");
    }
    if (target.accountStatus !== "active" || !target.isActive) {
      throw new OrderError(403, "Only active Buyer accounts can be promoted to Admin.");
    }

    const now = new Date();
    const [activeTrustRestriction] = await tx
      .select({ id: trust_actions.id })
      .from(trust_actions)
      .where(
        and(
          eq(trust_actions.subjectId, target.id),
          inArray(trust_actions.actionType, ["blocked", "temporary_restriction"]),
          isNull(trust_actions.revokedAt),
          or(isNull(trust_actions.endsAt), gt(trust_actions.endsAt, now)),
        ),
      )
      .limit(1);
    if (activeTrustRestriction) {
      throw new OrderError(403, "Buyers with an active trust restriction cannot be promoted to Admin.");
    }

    await tx.delete(admin_permissions).where(eq(admin_permissions.adminId, target.id));

    const [updated] = await tx
      .update(user)
      .set({
        role: ["admin"],
        updatedAt: now,
      })
      .where(eq(user.id, target.id))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
        updatedAt: user.updatedAt,
      });

    await revokeUserSessions(tx, target.id);
    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.promote",
      targetType: "admin",
      targetId: target.id,
      metadata: { email: target.email, previousRoles: roles },
      ...meta,
    });

    return updated;
  });

  if (promoted?.id) forgetUserStatus(promoted.id);
  return { admin: { ...promoted, permissions: [] as string[] } };
}
