"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listReports } from "@/src/features/admin/api/reports";
import type { AdminReportRow } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from "@/src/features/admin/components/AdminStateViews";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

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

  if (!canManage) {
    return <AdminErrorState message="Your Admin account does not have the reports.manage permission." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-neutral-900">Order Reports</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Inspect Buyer and Seller order reports and move actionable allegations to in_review before moderation ({total} matching).
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-agrivive-border bg-white p-4 sm:grid-cols-[1fr_220px]">
        <div>
          <label htmlFor="report-search" className="block text-xs font-semibold text-neutral-700">
            Search reported user, reporter, or details
          </label>
          <input
            id="report-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reports"
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
          />
        </div>
        <div>
          <label htmlFor="report-status" className="block text-xs font-semibold text-neutral-700">
            Report status
          </label>
          <select
            id="report-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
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
      </div>

      {loading ? (
        <AdminLoadingState label="Loading order reports..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : reports.length === 0 ? (
        <AdminEmptyState
          title="No matching order reports"
          description="Reports filed by Buyers and Sellers on reservations appear here for investigation."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-agrivive-border bg-white">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-agrivive-border bg-agrivive-background text-xs font-semibold text-neutral-700">
                <th className="px-4 py-3">Reported User</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Reporter</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Filed</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-agrivive-border">
              {reports.map((rep) => (
                <tr key={rep.id} className="hover:bg-agrivive-background/60">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-neutral-900">{rep.subjectName}</p>
                    <p className="text-xs text-neutral-600">{rep.subjectEmail}</p>
                  </td>
                  <td className="px-4 py-3.5 capitalize text-neutral-800">
                    {rep.reason.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-neutral-700">{rep.reporterName}</td>
                  <td className="px-4 py-3.5">
                    <AdminStatusBadge status={rep.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-neutral-600">
                    {formatDateTime(rep.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/admin/reports/${rep.id}`}
                      className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-background"
                    >
                      Open Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
