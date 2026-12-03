"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listReports } from "@/src/features/admin/api/reports";
import { AdminFilterBar } from "@/src/features/admin/components/AdminFilterBar";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminResponsiveList } from "@/src/features/admin/components/AdminResponsiveList";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import type { AdminReportRow } from "@/src/features/admin/types";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

const REPORT_QUICK_TABS = [
  { label: "All", value: "" },
  { label: "Submitted", value: "submitted" },
  { label: "In review", value: "in_review" },
  { label: "Resolved", value: "resolved" },
];

export default function AdminReportsQueuePage() {
  const { hasPermission } = useAdminAuth();
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canManage = hasPermission("reports.manage");

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!canManage) {
        if (!quiet) setLoading(false);
        return;
      }
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await listReports({ status: statusFilter || undefined, search }, signal);
        setReports(res.reports);
        setTotal(res.total);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load order reports.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [canManage, statusFilter, search],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: canManage,
    needsUser: true,
    match: (event) => event.type === "report.changed",
  });

  if (!canManage) return <AdminErrorState message="Your Admin account does not have the reports.manage permission." />;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Order Reports"
        description="Inspect Buyer and Seller order reports and move actionable allegations to in_review before moderation."
        badge={<span className="rounded-full border border-agrivive-border bg-agrivive-wash px-3 py-0.5 text-xs font-semibold tabular-nums text-neutral-700">{total} matching</span>}
      />

      <AdminFilterBar
        searchId="report-search"
        searchLabel="Search reported user, reporter, or details"
        searchPlaceholder="Search reports"
        searchValue={search}
        onSearchChange={setSearch}
        quickTabs={REPORT_QUICK_TABS}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        hasActiveFilters={Boolean(search || statusFilter)}
        onClearFilters={() => { setSearch(""); setStatusFilter(""); }}
      >
        <div className="w-full sm:w-52">
          <label htmlFor="report-status" className="block text-xs font-semibold text-neutral-700">Report status</label>
          <select
            id="report-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900 focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
          >
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="pending_corroboration">Awaiting corroboration</option>
            <option value="in_review">In review</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
            <option value="confirmed">Confirmed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </AdminFilterBar>

      {loading ? (
        <AdminLoadingState label="Loading order reports..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : reports.length === 0 ? (
        <AdminEmptyState title="No matching order reports" description="Reports filed by Buyers and Sellers on reservations appear here for investigation." />
      ) : (
        <AdminResponsiveList
          rows={reports}
          getKey={(rep) => rep.id}
          columns={[
            { key: "subject", header: "Reported User", render: (rep) => (<><p className="font-semibold text-neutral-900">{rep.subjectName}</p><p className="text-xs text-neutral-600">{rep.subjectEmail}</p></>) },
            { key: "reason", header: "Reason", render: (rep) => <span className="capitalize text-neutral-800">{rep.reason.replace(/_/g, " ")}</span> },
            { key: "reporter", header: "Reporter", render: (rep) => <span className="text-xs text-neutral-700">{rep.reporterName}</span> },
            { key: "status", header: "Status", render: (rep) => <AdminStatusBadge status={rep.status} /> },
            { key: "filed", header: "Filed", render: (rep) => <span className="text-xs tabular-nums text-neutral-600">{formatDateTime(rep.createdAt)}</span> },
            { key: "action", header: "Action", align: "right", render: (rep) => <Link href={`/admin/reports/${rep.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border bg-white px-3.5 text-xs font-semibold text-agrivive-primary transition-colors hover:bg-agrivive-mist">Open Report</Link> },
          ]}
          renderMobileCard={(rep) => (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-neutral-900">{rep.subjectName}</p>
                  <p className="truncate text-xs text-neutral-600">{rep.subjectEmail}</p>
                </div>
                <AdminStatusBadge status={rep.status} />
              </div>
              <p className="mt-2 text-xs font-medium capitalize text-neutral-800">{rep.reason.replace(/_/g, " ")}</p>
              <p className="mt-1 text-xs text-neutral-600">Reporter: {rep.reporterName} · {formatDateTime(rep.createdAt)}</p>
              <Link href={`/admin/reports/${rep.id}`} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-agrivive-border bg-agrivive-wash text-xs font-semibold text-agrivive-primary hover:bg-agrivive-mist">Open Report</Link>
            </>
          )}
        />
      )}
    </div>
  );
}
