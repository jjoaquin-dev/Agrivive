"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { getUserInvestigation, type UserInvestigationDetail } from "@/src/features/admin/api/users";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { UserModerationActionsCard } from "@/src/features/admin/components/UserModerationActionsCard";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

export default function AdminUserInvestigationPage() {
  const params = useParams<{ id: string }>();
  const userId = params?.id ?? "";
  const { hasAnyInvestigationPermission, hasPermission } = useAdminAuth();

  const [detail, setDetail] = useState<UserInvestigationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!hasAnyInvestigationPermission || !userId) {
        if (!quiet) setLoading(false);
        return;
      }
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getUserInvestigation(userId, signal);
        setDetail(res);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load user investigation.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [hasAnyInvestigationPermission, userId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: hasAnyInvestigationPermission && Boolean(userId),
    needsUser: true,
    match: (event) =>
      (event.type === "user.changed" && event.userId === userId) ||
      event.type === "report.changed",
  });

  if (!hasAnyInvestigationPermission) {
    return <AdminErrorState message="You do not have permission to view user investigations." />;
  }

  const canManageReports = hasPermission("reports.manage");

  return (
    <div className="space-y-6">
      <Link
        href="/admin/users"
        className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-agrivive-primary hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        <span>Back to Buyers &amp; Sellers</span>
      </Link>

      {loading ? (
        <AdminLoadingState label="Loading user investigation..." />
      ) : error || !detail ? (
        <AdminErrorState message={error || "User not found."} onRetry={() => void load()} />
      ) : (
        <>
          <section className="rounded-2xl border border-agrivive-border bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold text-neutral-900">{detail.user.name}</h1>
                <p className="mt-1 text-sm text-neutral-600">
                  {detail.user.email} · Roles:{" "}
                  <span className="font-semibold capitalize">{detail.user.roles.join(", ")}</span> · Joined{" "}
                  {formatDateTime(detail.user.createdAt)}
                </p>
                {detail.user.suspendedUntil ? (
                  <p className="mt-1 text-xs font-semibold text-[#92400E]">
                    Suspended until {formatDateTime(detail.user.suspendedUntil)}
                  </p>
                ) : null}
                {detail.user.statusReason ? (
                  <p className="mt-1 text-xs text-neutral-700">Current reason: {detail.user.statusReason}</p>
                ) : null}
              </div>
              <AdminStatusBadge status={detail.user.accountStatus} />
            </div>

            <div className="mt-5 grid gap-4 border-t border-agrivive-border pt-4 sm:grid-cols-2">
              <div className="rounded-xl bg-agrivive-background p-3.5">
                <p className="text-xs font-semibold text-neutral-600">Automated Trust Standing</p>
                <p className="mt-1 text-sm font-bold capitalize text-neutral-900">
                  Level: {detail.trustStanding.level.replace(/_/g, " ")} ({detail.trustStanding.score} pts)
                </p>
              </div>
              {detail.sellerProfile ? (
                <div className="rounded-xl bg-agrivive-background p-3.5">
                  <p className="text-xs font-semibold text-neutral-600">Seller Stall</p>
                  <p className="mt-1 text-sm font-bold text-neutral-900">{detail.sellerProfile.shopName}</p>
                  <p className="text-xs text-neutral-600">{detail.sellerProfile.detailAddress}</p>
                </div>
              ) : null}
            </div>
          </section>

          <UserModerationActionsCard
            userId={detail.user.id}
            userName={detail.user.name}
            accountStatus={detail.user.accountStatus}
            isActive={detail.user.isActive}
            inReviewReports={detail.inReviewReports}
            onCompleted={() => void load()}
          />

          <section className="rounded-2xl border border-agrivive-border bg-white p-6">
            <h2 className="font-heading text-lg font-bold text-neutral-900">Reports Against This User</h2>
            {detail.reportsAgainst.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-600">No order reports have been filed against this user.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {detail.reportsAgainst.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-agrivive-border bg-agrivive-background p-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold capitalize text-neutral-900">
                          {rep.reason.replace(/_/g, " ")}
                        </span>
                        <AdminStatusBadge status={rep.status} />
                      </div>
                      <p className="mt-1 text-xs text-neutral-600">
                        Reporter: {rep.reporterName} · {formatDateTime(rep.createdAt)}
                      </p>
                    </div>
                    {canManageReports ? (
                      <Link
                        href={`/admin/reports/${rep.id}`}
                        className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border bg-white px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-neutral-50"
                      >
                        Manage Report
                      </Link>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-agrivive-border bg-white p-6">
            <h2 className="font-heading text-lg font-bold text-neutral-900">Moderation History</h2>
            {detail.moderationHistory.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-600">No manual moderation actions recorded for this user.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {detail.moderationHistory.map((item) => (
                  <div key={item.id} className="rounded-xl border border-agrivive-border bg-agrivive-background p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold capitalize text-neutral-900">
                        {item.action.replace(/_/g, " ")} ({item.previousStatus} to {item.newStatus})
                      </p>
                      <p className="text-xs text-neutral-600">{formatDateTime(item.createdAt)}</p>
                    </div>
                    <p className="mt-1 text-xs text-neutral-800">{item.reason}</p>
                    <p className="mt-1 text-xs text-neutral-600">
                      By {item.actorName || item.actorId}
                      {item.durationHours ? ` · Duration: ${item.durationHours}h` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
