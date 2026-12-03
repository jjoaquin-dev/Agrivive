import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db } from "../../../db";
import { account, user } from "../../../db/schema";
import { auth } from "../../auth";
import { OrderError } from "../../../utils/order-types";
import { resolveWebAppBaseUrl } from "../../../utils/admin-access";
import { readRequestMeta, writeAuditLog } from "../../../utils/audit-log";
import type { AdminCreateBody } from "../model/super-admin.admins";

export async function createAdminAccount(
  actorId: string,
  input: AdminCreateBody,
  headers?: Headers,
) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone?.trim() || null;

  if (!name) throw new OrderError(400, "Admin name is required.");
  if (!email) throw new OrderError(400, "Admin email is required.");
  if (input.password !== undefined && input.password.length < 8) {
    throw new OrderError(400, "Password must be at least 8 characters.");
  }

  const rawPassword = input.password ?? randomBytes(24).toString("base64url");
  const passwordHash = await hashPassword(rawPassword);
  const shouldSendReset = input.sendResetEmail ?? !input.password;
  const meta = readRequestMeta(headers);

  const created = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1);
    if (existing) {
      throw new OrderError(409, "An account with this email already exists.");
    }

    const adminId = crypto.randomUUID();
    const now = new Date();
    const [adminRow] = await tx
      .insert(user)
      .values({
        id: adminId,
        name,
        email,
        phone,
        emailVerified: true,
        role: ["admin"],
        accountStatus: "active",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
      .returning({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        accountStatus: user.accountStatus,
        isActive: user.isActive,
        createdAt: user.createdAt,
      });

    if (!adminRow) throw new Error("Could not create Admin account.");

    await tx.insert(account).values({
      id: crypto.randomUUID(),
      accountId: adminId,
      providerId: "credential",
      userId: adminId,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog(tx, {
      actorId,
      actorRole: "super_admin",
      action: "admin.create",
      targetType: "admin",
      targetId: adminRow.id,
      metadata: { name, email, phone, resetEmailTriggered: shouldSendReset },
      ...meta,
    });

    return adminRow;
  });

  let resetEmailSent = false;
  if (shouldSendReset) {
    try {
      await auth.api.requestPasswordReset({
        body: {
          email,
          redirectTo: `${resolveWebAppBaseUrl()}/reset-password`,
        },
      });
      resetEmailSent = true;
    } catch (err) {
      console.error("Could not send initial password reset email to new Admin", err);
    }
  }

  return {
    admin: {
      ...created,
      permissions: [] as string[],
    },
    resetEmailSent,
  };
}
