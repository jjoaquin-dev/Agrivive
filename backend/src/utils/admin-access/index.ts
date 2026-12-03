import { and, desc, eq } from "drizzle-orm";
import { order_reports, session, user } from "../../db/schema";
import { OrderError, type OrderTransaction } from "../order-types";
import type { AccountStatus } from "../admin-permissions";

export interface TargetAccountRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string[];
  accountStatus: AccountStatus;
  suspendedUntil: Date | null;
  statusReason: string | null;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function resolveActorAdminRole(roles: readonly string[]): "super_admin" | "admin" {
  return roles.includes("super_admin") ? "super_admin" : "admin";
}

export function assertNotSelf(actorId: string, targetId: string, actionLabel = "modify your own account") {
  if (actorId === targetId) {
    throw new OrderError(403, `You cannot ${actionLabel}.`);
  }
}

export async function lockTargetAccount(tx: OrderTransaction, targetId: string): Promise<TargetAccountRow> {
  const [row] = await tx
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
    .where(eq(user.id, targetId))
    .for("update")
    .limit(1);

  if (!row) throw new OrderError(404, "Account not found.");
  return {
    ...row,
    role: row.role ?? [],
    accountStatus: row.accountStatus as AccountStatus,
  };
}

export function assertTargetIsAdminOnly(target: TargetAccountRow) {
  if (target.role.includes("super_admin")) {
    throw new OrderError(403, "Super Admin accounts cannot be managed through Admin controls.");
  }
  if (!target.role.includes("admin")) {
    throw new OrderError(404, "Admin account not found.");
  }
}

export function assertTargetIsBuyerOrSeller(target: TargetAccountRow) {
  if (target.role.includes("admin") || target.role.includes("super_admin")) {
    throw new OrderError(403, "Moderation actions only apply to Buyers and Sellers.");
  }
  if (!target.role.includes("buyer") && !target.role.includes("seller")) {
    throw new OrderError(400, "Target account is neither a Buyer nor a Seller.");
  }
}

export async function assertHasInReviewReport(
  tx: OrderTransaction,
  targetUserId: string,
  reportId?: string,
): Promise<string> {
  if (reportId) {
    const [matched] = await tx
      .select({ id: order_reports.id, status: order_reports.status, subjectId: order_reports.subjectId })
      .from(order_reports)
      .where(eq(order_reports.id, reportId))
      .limit(1);
    if (!matched || matched.subjectId !== targetUserId) {
      throw new OrderError(404, "Report not found for this user.");
    }
    if (matched.status !== "in_review") {
      throw new OrderError(409, "The selected report must have status in_review before taking moderation action.");
    }
    return matched.id;
  }

  const [openInReview] = await tx
    .select({ id: order_reports.id })
    .from(order_reports)
    .where(and(eq(order_reports.subjectId, targetUserId), eq(order_reports.status, "in_review")))
    .orderBy(desc(order_reports.createdAt))
    .limit(1);

  if (!openInReview) {
    throw new OrderError(409, "An in_review report for this user is required before moderating.");
  }
  return openInReview.id;
}

export async function revokeUserSessions(tx: OrderTransaction, userId: string) {
  await tx.delete(session).where(eq(session.userId, userId));
}

export function resolveWebAppBaseUrl(): string {
  const explicit = process.env.WEB_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const firstTrusted = (process.env.WEB_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .find(Boolean);
  if (firstTrusted) return firstTrusted.replace(/\/$/, "");
  return "http://localhost:3001";
}
