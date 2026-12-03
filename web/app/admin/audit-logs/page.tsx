"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listAuditLogs } from "@/src/features/admin/api/superAdmin";
import type { AuditLogEntry } from "@/src/features/admin/types";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from "@/src/features/admin/components/AdminStateViews";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

const PAGE_SIZE = 30;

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
      <div>
        <h1 className="font-heading text-2xl font-bold text-neutral-900">System Audit Logs</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Append-only record of Super Admin and Admin actions ({total} entries). Audit logs cannot be edited or deleted.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-agrivive-border bg-white p-4 sm:grid-cols-[1fr_220px]">
        <div>
          <label htmlFor="audit-action-filter" className="block text-xs font-semibold text-neutral-700">
            Filter by action name
          </label>
          <input
            id="audit-action-filter"
            type="search"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setOffset(0);
            }}
            placeholder="e.g. admin.create, user.suspend, feature_flag.toggle"
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
          />
        </div>
        <div>
          <label htmlFor="audit-target-filter" className="block text-xs font-semibold text-neutral-700">
            Target type
          </label>
          <select
            id="audit-target-filter"
            value={targetType}
            onChange={(e) => {
              setTargetType(e.target.value);
              setOffset(0);
            }}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
          >
            <option value="">All target types</option>
            <option value="admin">Admin account</option>
            <option value="user">Buyer / Seller</option>
            <option value="accreditation_application">Accreditation</option>
            <option value="report">Order report</option>
            <option value="feature_flag">Feature flag</option>
          </select>
        </div>
      </div>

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
          {logs.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-agrivive-border bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-block rounded-md border border-agrivive-border bg-agrivive-background px-2 py-0.5 text-xs font-bold text-neutral-900">
                    {entry.action}
                  </span>
                  <p className="mt-1.5 text-sm text-neutral-800">
                    Actor: <span className="font-semibold">{entry.actorName || entry.actorId}</span> ({entry.actorRole}) · Target:{" "}
                    <span className="font-semibold">{entry.targetType}</span> ({entry.targetId})
                  </p>
                </div>
                <p className="text-xs text-neutral-600">{formatDateTime(entry.createdAt)}</p>
              </div>
              {Object.keys(entry.metadata ?? {}).length > 0 ? (
                <pre className="mt-3 overflow-x-auto rounded-xl bg-agrivive-background p-3 text-xs text-neutral-800">
                  {JSON.stringify(entry.metadata, null, 2)}
                </pre>
              ) : null}
            </article>
          ))}

          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={offset === 0}
              onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              className="min-h-11 rounded-xl bg-white px-4 text-xs font-semibold"
            >
              Previous page
            </Button>
            <p className="text-xs text-neutral-600">
              Showing {offset + 1} to {Math.min(offset + logs.length, total)} of {total}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={offset + PAGE_SIZE >= total}
              onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              className="min-h-11 rounded-xl bg-white px-4 text-xs font-semibold"
            >
              Next page
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
