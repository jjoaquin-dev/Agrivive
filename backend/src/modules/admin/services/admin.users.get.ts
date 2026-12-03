import { and, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "../../../db";
import {
  order_reports,
  sellers_profile,
  trust_actions,
  user,
  user_moderation_history,
} from "../../../db/schema";
import { OrderError } from "../../../utils/order-types";
import { assertTargetIsBuyerOrSeller } from "../../../utils/admin-access";
import type { AccountStatus } from "../../../utils/admin-permissions";
import { readTrustStanding } from "../../../utils/trust/standing";

export async function getUserInvestigation(targetUserId: string) {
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
      lastActiveAt: user.lastActiveAt,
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
  const reporter = alias(user, "reporter");

  const [stallProfile, standing, reportsAgainst, automatedActions, modHistory] = await Promise.all([
    targetRow.role?.includes("seller")
      ? db
          .select({
            id: sellers_profile.id,
            shopName: sellers_profile.shopName,
            detailAddress: sellers_profile.detailAddress,
            phoneNumber: sellers_profile.phoneNumber,
            createdAt: sellers_profile.createdAt,
          })
          .from(sellers_profile)
          .where(and(eq(sellers_profile.userId, targetUserId), eq(sellers_profile.isCurrent, true)))
          .limit(1)
          .then((r) => r[0] ?? null)
      : Promise.resolve(null),
    readTrustStanding(targetUserId),
    db
      .select({
        id: order_reports.id,
        orderId: order_reports.orderId,
        reason: order_reports.reason,
        details: order_reports.details,
        status: order_reports.status,
        resolution: order_reports.resolution,
        adminNotes: order_reports.adminNotes,
        reporterId: order_reports.reporterId,
        reporterName: reporter.name,
        createdAt: order_reports.createdAt,
        reviewedAt: order_reports.reviewedAt,
      })
      .from(order_reports)
      .innerJoin(reporter, eq(order_reports.reporterId, reporter.id))
      .where(eq(order_reports.subjectId, targetUserId))
      .orderBy(desc(order_reports.createdAt))
      .limit(25),
    db
      .select({
        id: trust_actions.id,
        actionType: trust_actions.actionType,
        level: trust_actions.level,
        weightedPoints: trust_actions.weightedPoints,
        reason: trust_actions.reason,
        startsAt: trust_actions.startsAt,
        endsAt: trust_actions.endsAt,
        revokedAt: trust_actions.revokedAt,
        createdAt: trust_actions.createdAt,
      })
      .from(trust_actions)
      .where(eq(trust_actions.subjectId, targetUserId))
      .orderBy(desc(trust_actions.createdAt))
      .limit(15),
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
        createdAt: user_moderation_history.createdAt,
      })
      .from(user_moderation_history)
      .leftJoin(actor, eq(user_moderation_history.actorId, actor.id))
      .where(eq(user_moderation_history.targetUserId, targetUserId))
      .orderBy(desc(user_moderation_history.createdAt))
      .limit(25),
  ]);

  const inReviewReports = reportsAgainst.filter((r) => r.status === "in_review");

  return {
    user: {
      ...targetRow,
      roles: targetRow.role ?? [],
    },
    sellerProfile: stallProfile,
    trustStanding: {
      score: standing.score,
      level: standing.level,
      trusted: standing.trusted,
      underWatch: standing.underWatch,
      needsReview: standing.needsReview,
      rating: standing.rating,
      fault: standing.fault,
    },
    inReviewReports,
    reportsAgainst,
    automatedTrustActions: automatedActions,
    moderationHistory: modHistory,
  };
}
