import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
} from "../../../utils/admin-access";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminUpdateBody } from "../model/super-admin.admins";

export async function updateAdminAccount(
  actorId: string,
  adminId: string,
  input: AdminUpdateBody,
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "edit your own account");
  if (input.name === undefined && input.phone === undefined) {
    throw new OrderError(400, "Provide name or phone to update.");
  }

  const nextName = input.name !== undefined ? input.name.trim() : undefined;
  if (nextName !== undefined && !nextName) {
    throw new OrderError(400, "Admin name cannot be empty.");
  }
  const nextPhone =
    input.phone !== undefined ? (input.phone ? input.phone.trim() || null : null) : undefined;

  const meta = readRequestMeta(headers);

  return db.transaction(async (tx) => {
    const target = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(target);

    const updates: { name?: string; phone?: string | null; updatedAt: Date } = {
      updatedAt: new Date(),
    };
    if (nextName !== undefined) updates.name = nextName;
    if (nextPhone !== undefined) updates.phone = nextPhone;

    const [updated] = await tx
      .update(user)
      .set(updates)
      .where(eq(user.id, adminId))
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
        updatedAt: user.updatedAt,
      });

    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.update",
      targetType: "admin",
      targetId: adminId,
      metadata: {
        previous: { name: target.name, phone: target.phone },
        updated: {
          name: updated?.name ?? target.name,
          phone: updated?.phone ?? target.phone,
        },
      },
      ...meta,
    });

    return { admin: updated };
  });
}
