"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listAuditLogs } from "@/src/features/admin/api/superAdmin";
import { AdminFilterBar } from "@/src/features/admin/components/AdminFilterBar";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import type { AuditLogEntry } from "@/src/features/admin/types";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

const PAGE_SIZE = 30;
const TARGET_TABS = [
  { label: "All targets", value: "" },
  { label: "Admin accounts", value: "admin" },
  { label: "Buyers & Sellers", value: "user" },
  { label: "Accreditation", value: "accreditation_application" },
  { label: "Reports", value: "report" },
  { label: "Flags", value: "feature_flag" },
];

export default function SuperAdminAuditLogsPage() {
  const { isSuperAdmin } = useAdminAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState("");
  const [targetType, setTargetType] = useState("");
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!isSuperAdmin) return;
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await listAuditLogs(
          { action: actionFilter, targetType: targetType || undefined, limit: PAGE_SIZE, offset },
          signal,
        );
        setLogs(res.logs);
        setTotal(res.total);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load audit logs.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [isSuperAdmin, actionFilter, targetType, offset],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: isSuperAdmin,
    needsUser: true,
    match: (event) => event.type === "audit.changed",
  });

  if (!isSuperAdmin) {
    return <AdminErrorState message="Only the Super Admin can read system audit logs." />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="System Audit Logs"
        description="Append-only record of Super Admin and Admin actions. Audit logs cannot be edited or deleted."
        badge={
          <span className="rounded-full border border-agrivive-border bg-agrivive-wash px-3 py-0.5 text-xs font-semibold tabular-nums text-neutral-700">
            {total} entries
          </span>
        }
      />

      <AdminFilterBar
        searchId="audit-action-filter"
        searchLabel="Filter by action name"
        searchPlaceholder="e.g. admin.create, user.suspend, feature_flag.toggle"
        searchValue={actionFilter}
        onSearchChange={(v) => { setActionFilter(v); setOffset(0); }}
        quickTabs={TARGET_TABS}
        activeTab={targetType}
        onTabChange={(v) => { setTargetType(v); setOffset(0); }}
        hasActiveFilters={Boolean(actionFilter || targetType)}
        onClearFilters={() => { setActionFilter(""); setTargetType(""); setOffset(0); }}
      />

      {loading ? (
        <AdminLoadingState label="Loading system audit logs..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : logs.length === 0 ? (
        <AdminEmptyState
          title="No audit log entries found"
          description="Administrative actions appear here automatically as soon as an Admin or Super Admin makes a change."
        />
      ) : (
        <div className="space-y-3">
          {logs.map((entry) => {
            const hasMeta = Object.keys(entry.metadata ?? {}).length > 0;
            return (
              <article key={entry.id} className="rounded-2xl border border-agrivive-border bg-white p-4 shadow-[0_2px_10px_rgba(20,35,26,0.03)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-lg border border-agrivive-border bg-agrivive-wash px-2.5 py-0.5 text-xs font-bold text-neutral-900">
                        {entry.action}
                      </span>
                      <span className="rounded-full bg-agrivive-mist px-2.5 py-0.5 text-xs font-semibold capitalize text-agrivive-forest">
                        {entry.actorRole.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-800">
                      <span className="font-semibold">{entry.actorName || entry.actorId}</span> acted on{" "}
                      <span className="font-semibold">{entry.targetType.replace(/_/g, " ")}</span> ({entry.targetId})
                    </p>
                  </div>
                  <p className="shrink-0 text-xs tabular-nums text-neutral-600">{formatDateTime(entry.createdAt)}</p>
                </div>

                {hasMeta ? (
                  <details className="mt-3 rounded-xl border border-agrivive-border/80 bg-agrivive-wash px-3 py-2">
                    <summary className="cursor-pointer text-xs font-semibold text-agrivive-primary">
                      Inspect event metadata
                    </summary>
                    <pre className="mt-2 overflow-x-auto text-xs text-neutral-800">
                      {JSON.stringify(entry.metadata, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </article>
            );
          })}

          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={offset === 0}
              onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              className="min-h-11 cursor-pointer rounded-xl bg-white px-4 text-xs font-semibold"
            >
              Previous page
            </Button>
            <p className="text-xs tabular-nums text-neutral-600">
              Showing {offset + 1} to {Math.min(offset + logs.length, total)} of {total}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={offset + PAGE_SIZE >= total}
              onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              className="min-h-11 cursor-pointer rounded-xl bg-white px-4 text-xs font-semibold"
            >
              Next page
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
