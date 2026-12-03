import { db } from "../../../db";
import { auth } from "../../auth";
import { OrderError } from "../../../utils/order-types";
import {
  assertNotSelf,
  assertTargetIsAdminOnly,
  lockTargetAccount,
  resolveWebAppBaseUrl,
} from "../../../utils/admin-access";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";

export async function sendAdminPasswordReset(
  actorId: string,
  adminId: string,
  headers?: Headers,
) {
  assertNotSelf(actorId, adminId, "trigger a password reset for your own account");
  const meta = readRequestMeta(headers);

  const target = await db.transaction(async (tx) => {
    const locked = await lockTargetAccount(tx, adminId);
    assertTargetIsAdminOnly(locked);
    if (locked.accountStatus !== "active" || !locked.isActive) {
      throw new OrderError(409, "Reactivate this Admin account before sending a password reset email.");
    }
    return locked;
  });

  try {
    await auth.api.requestPasswordReset({
      body: {
        email: target.email,
        redirectTo: `${resolveWebAppBaseUrl()}/reset-password`,
      },
    });
  } catch (err) {
    console.error("Failed to trigger Admin password reset email", err);
    throw new OrderError(502, "Could not send the password reset email.");
  }

  await db.transaction(async (tx) => {
    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.password_reset",
      targetType: "admin",
      targetId: adminId,
      metadata: { email: target.email },
      ...meta,
    });
  });

  return { success: true, email: target.email };
}
