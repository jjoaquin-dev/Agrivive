"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { getReportDetail } from "@/src/features/admin/api/reports";
import type { AdminReportRow } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { ReportStatusForm } from "@/src/features/admin/components/ReportStatusForm";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

export default function AdminReportDetailPage() {
  const params = useParams<{ id: string }>();
  const reportId = params?.id ?? "";
  const { hasPermission } = useAdminAuth();

  const [report, setReport] = useState<AdminReportRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canManage = hasPermission("reports.manage");

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!canManage || !reportId) return;
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getReportDetail(reportId, signal);
        setReport(res.report);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load report.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [canManage, reportId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: canManage && Boolean(reportId),
    needsUser: true,
    match: (event) =>
      (event.type === "report.changed" && event.reportId === reportId) ||
      event.type === "user.changed",
  });

  if (!canManage) {
    return <AdminErrorState message="Missing permission: reports.manage." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/reports"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-agrivive-primary hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Back to Order Reports</span>
        </Link>
        {report ? (
          <Link
            href={`/admin/users/${report.subjectId}`}
            className="inline-flex min-h-11 items-center rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            Investigate Reported User
          </Link>
        ) : null}
      </div>

      {loading ? (
        <AdminLoadingState label="Loading report details..." />
      ) : error || !report ? (
        <AdminErrorState message={error || "Report not found."} onRetry={() => void load()} />
      ) : (
        <>
          <section className="rounded-2xl border border-agrivive-border bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold capitalize text-neutral-900">
                  {report.reason.replace(/_/g, " ")}
                </h1>
                <p className="mt-1 text-sm text-neutral-600">
                  Filed {formatDateTime(report.createdAt)} · Order ID: {report.orderId} ({report.orderStatus})
                </p>
              </div>
              <AdminStatusBadge status={report.status} />
            </div>

            <div className="mt-5 grid gap-4 border-t border-agrivive-border pt-4 sm:grid-cols-2">
              <div className="rounded-xl bg-agrivive-background p-3.5">
                <p className="text-xs font-semibold text-neutral-600">Reported User (Subject)</p>
                <p className="mt-1 text-sm font-bold text-neutral-900">{report.subjectName}</p>
                <p className="text-xs text-neutral-600">{report.subjectEmail}</p>
              </div>
              <div className="rounded-xl bg-agrivive-background p-3.5">
                <p className="text-xs font-semibold text-neutral-600">Reporter</p>
                <p className="mt-1 text-sm font-bold text-neutral-900">{report.reporterName}</p>
                <p className="text-xs text-neutral-600">{report.reporterEmail}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-agrivive-border p-4">
              <p className="text-xs font-semibold text-neutral-600">Report Details</p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm text-neutral-800">{report.details}</p>
            </div>

            <div className="mt-5">
              <h2 className="text-sm font-bold text-neutral-900">Attached Evidence</h2>
              {(report.evidence ?? []).length === 0 ? (
                <p className="mt-1 text-xs text-neutral-600">No evidence files uploaded for this report.</p>
              ) : (
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {(report.evidence ?? []).map((file, idx) => (
                    <a
                      key={file.id}
                      href={file.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-agrivive-border bg-agrivive-background px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-white"
                    >
                      <ExternalLink aria-hidden="true" className="size-3.5" />
                      <span>
                        Evidence #{idx + 1} ({(file.sizeBytes / 1024).toFixed(1)} KB)
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </section>

          <ReportStatusForm report={report} onSaved={() => load()} />
        </>
      )}
    </div>
  );
}
