"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listAccreditation } from "@/src/features/admin/api/accreditation";
import { AdminFilterBar } from "@/src/features/admin/components/AdminFilterBar";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminResponsiveList } from "@/src/features/admin/components/AdminResponsiveList";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import type { AccreditationApplicationRow } from "@/src/features/admin/types";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

const STATUS_TABS = [
  { label: "Pending review", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "All", value: "" },
];

export default function AdminAccreditationQueuePage() {
  const { isSuperAdmin, hasPermission, isFeatureEnabled } = useAdminAuth();
  const [apps, setApps] = useState<AccreditationApplicationRow[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canReview = hasPermission("accreditation.review");
  const flagEnabled = isFeatureEnabled("accreditation");

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!canReview || (!flagEnabled && !isSuperAdmin)) {
        if (!quiet) setLoading(false);
        return;
      }
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await listAccreditation(
          { status: statusFilter || undefined, targetRole: roleFilter || undefined, search },
          signal,
        );
        setApps(res.applications);
        setTotal(res.total);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load accreditation queue.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [canReview, flagEnabled, isSuperAdmin, statusFilter, roleFilter, search],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: canReview && (flagEnabled || isSuperAdmin),
    needsUser: true,
    match: (event) => event.type === "accreditation.changed" || event.type === "feature.changed",
  });

  if (!canReview) return <AdminErrorState message="Your Admin account does not have the accreditation.review permission." />;
  if (!flagEnabled && !isSuperAdmin) {
    return (
      <AdminEmptyState
        title="Accreditation Feature Is Disabled"
        description="Registration currently uses email OTP verification. Admins cannot bypass disabled feature flags."
      />
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Accreditation Applications"
        description="Review Buyer and Seller identity documents and approve or reject registration applications."
        badge={<span className="rounded-full border border-agrivive-border bg-agrivive-wash px-3 py-0.5 text-xs font-semibold tabular-nums text-neutral-700">{total} matching</span>}
      />

      {!flagEnabled && isSuperAdmin ? (
        <div className="rounded-2xl border border-[#F5D08A] bg-[#FEF3C7]/60 px-4 py-3 text-xs font-semibold text-[#92400E]">
          Accreditation registration is currently disabled (Email OTP active). You are viewing this queue using Super Admin feature-flag bypass.
        </div>
      ) : null}

      <AdminFilterBar
        searchId="acc-search"
        searchLabel="Applicant name or email"
        searchPlaceholder="Search applicants"
        searchValue={search}
        onSearchChange={setSearch}
        quickTabs={STATUS_TABS}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        hasActiveFilters={Boolean(search || roleFilter || statusFilter !== "pending")}
        onClearFilters={() => { setSearch(""); setRoleFilter(""); setStatusFilter("pending"); }}
      >
        <div className="w-full sm:w-48">
          <label htmlFor="acc-role" className="block text-xs font-semibold text-neutral-700">Target role</label>
          <select
            id="acc-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900 focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
          >
            <option value="">Buyer &amp; Seller</option>
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
          </select>
        </div>
      </AdminFilterBar>

      {loading ? (
        <AdminLoadingState label="Loading accreditation applications..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : apps.length === 0 ? (
        <AdminEmptyState title="No matching accreditation applications" description="Submitted Buyer and Seller accreditation applications appear here for document review." />
      ) : (
        <AdminResponsiveList
          rows={apps}
          getKey={(app) => app.id}
          columns={[
            { key: "applicant", header: "Applicant", render: (app) => (<><p className="font-semibold text-neutral-900">{app.applicantName}</p><p className="text-xs text-neutral-600">{app.applicantEmail}</p></>) },
            { key: "role", header: "Role", render: (app) => <span className="capitalize text-neutral-800">{app.targetRole}</span> },
            { key: "status", header: "Status", render: (app) => <AdminStatusBadge status={app.status} /> },
            { key: "submitted", header: "Submitted", render: (app) => <span className="text-xs tabular-nums text-neutral-600">{formatDateTime(app.createdAt)}</span> },
            { key: "action", header: "Review", align: "right", render: (app) => <Link href={`/admin/accreditation/${app.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border bg-white px-3.5 text-xs font-semibold text-agrivive-primary transition-colors hover:bg-agrivive-mist">Inspect Application</Link> },
          ]}
          renderMobileCard={(app) => (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-neutral-900">{app.applicantName}</p>
                  <p className="truncate text-xs text-neutral-600">{app.applicantEmail}</p>
                </div>
                <AdminStatusBadge status={app.status} />
              </div>
              <p className="mt-2 text-xs capitalize text-neutral-600">Role: {app.targetRole} · {formatDateTime(app.createdAt)}</p>
              <Link href={`/admin/accreditation/${app.id}`} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-agrivive-border bg-agrivive-wash text-xs font-semibold text-agrivive-primary hover:bg-agrivive-mist">Inspect Application</Link>
            </>
          )}
        />
      )}
    </div>
  );
}
