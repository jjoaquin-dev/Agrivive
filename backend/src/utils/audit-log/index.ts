import { audit_logs } from "../../db/schema";
import type { OrderTransaction } from "../order-types";

export interface AuditLogInput {
  actorId: string;
  actorRole: "super_admin" | "admin";
  action: string;
  targetType: "admin" | "user" | "accreditation_application" | "report" | "feature_flag";
  targetId: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export function readRequestMeta(headers?: Headers): { ipAddress: string | null; userAgent: string | null } {
  if (!headers) return { ipAddress: null, userAgent: null };
  const forwarded = headers.get("cf-connecting-ip")
    ?? headers.get("x-real-ip")
    ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    ?? null;
  const userAgent = headers.get("user-agent")?.slice(0, 500) ?? null;
  return { ipAddress: forwarded, userAgent };
}

export async function writeAuditLog(tx: OrderTransaction, input: AuditLogInput) {
  await tx.insert(audit_logs).values({
    actorId: input.actorId,
    actorRole: input.actorRole,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId,
    metadata: input.metadata ?? {},
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
  });
}
