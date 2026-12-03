"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listUsers } from "@/src/features/admin/api/users";
import { AdminFilterBar } from "@/src/features/admin/components/AdminFilterBar";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminResponsiveList } from "@/src/features/admin/components/AdminResponsiveList";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import type { AccountStatus, ModeratableUserRow } from "@/src/features/admin/types";
import { formatDate } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

const ROLE_TABS = [
  { label: "Buyers & Sellers", value: "" },
  { label: "Buyers", value: "buyer" },
  { label: "Sellers", value: "seller" },
];

export default function AdminUsersDirectoryPage() {
  const { hasAnyInvestigationPermission } = useAdminAuth();
  const [users, setUsers] = useState<ModeratableUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [roleFilter, setRoleFilter] = useState<"" | "buyer" | "seller">("");
  const [statusFilter, setStatusFilter] = useState<"" | AccountStatus>("");
  const [onlyInReview, setOnlyInReview] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!hasAnyInvestigationPermission) {
        if (!quiet) setLoading(false);
        return;
      }
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await listUsers(
          {
            role: roleFilter || undefined,
            accountStatus: statusFilter || undefined,
            hasInReviewReport: onlyInReview || undefined,
            search,
          },
          signal,
        );
        setUsers(res.users);
        setTotal(res.total);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load users.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [hasAnyInvestigationPermission, roleFilter, statusFilter, onlyInReview, search],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: hasAnyInvestigationPermission,
    needsUser: true,
    match: (event) => event.type === "user.changed" || event.type === "report.changed",
  });

  if (!hasAnyInvestigationPermission) {
    return <AdminErrorState message="Your Admin account needs reports.manage, users.warn, users.suspend, or users.block to inspect users." />;
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Buyers & Sellers"
        description="Investigate Buyer and Seller accounts, review moderation history, and apply permitted actions. Admins and the Super Admin are excluded."
        badge={<span className="rounded-full border border-agrivive-border bg-agrivive-wash px-3 py-0.5 text-xs font-semibold tabular-nums text-neutral-700">{total} matching</span>}
      />

      <AdminFilterBar
        searchId="user-search"
        searchLabel="Search name, email, or phone"
        searchPlaceholder="Search Buyers and Sellers"
        searchValue={search}
        onSearchChange={setSearch}
        quickTabs={ROLE_TABS}
        activeTab={roleFilter}
        onTabChange={(v) => setRoleFilter(v as "" | "buyer" | "seller")}
        hasActiveFilters={Boolean(search || roleFilter || statusFilter || onlyInReview)}
        onClearFilters={() => { setSearch(""); setRoleFilter(""); setStatusFilter(""); setOnlyInReview(false); }}
      >
        <div className="w-full sm:w-48">
          <label htmlFor="user-status" className="block text-xs font-semibold text-neutral-700">Account status</label>
          <select
            id="user-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "" | AccountStatus)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900 focus:border-agrivive-primary focus:outline-none focus:ring-2 focus:ring-agrivive-primary/15"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="pending_accreditation">Pending accreditation</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
        <label htmlFor="user-inreview-only" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-agrivive-border bg-agrivive-wash px-3 text-xs font-semibold text-neutral-800">
          <input id="user-inreview-only" type="checkbox" checked={onlyInReview} onChange={(e) => setOnlyInReview(e.target.checked)} className="size-4 accent-agrivive-primary" />
          <span>Open in_review only</span>
        </label>
      </AdminFilterBar>

      {loading ? (
        <AdminLoadingState label="Loading Buyer and Seller accounts..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : users.length === 0 ? (
        <AdminEmptyState title="No matching Buyer or Seller accounts" description="Clear one of the active filters to view all marketplace Buyers and Sellers." />
      ) : (
        <AdminResponsiveList
          rows={users}
          getKey={(u) => u.id}
          columns={[
            { key: "account", header: "Account", render: (u) => (<><p className="font-semibold text-neutral-900">{u.name}</p><p className="text-xs text-neutral-600">{u.email}</p></>) },
            { key: "roles", header: "Roles", render: (u) => <span className="capitalize text-neutral-800">{u.roles.join(", ")}</span> },
            { key: "status", header: "Status", render: (u) => <AdminStatusBadge status={u.accountStatus} /> },
            {
              key: "reports",
              header: "In-Review Reports",
              render: (u) => u.inReviewReportCount > 0 ? <span className="rounded-full border border-[#93C5FD] bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#1E40AF]">{u.inReviewReportCount} in review</span> : <span className="text-xs text-neutral-500">0</span>,
            },
            { key: "joined", header: "Joined", render: (u) => <span className="text-xs tabular-nums text-neutral-600">{formatDate(u.createdAt)}</span> },
            { key: "action", header: "Investigate", align: "right", render: (u) => <Link href={`/admin/users/${u.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border bg-white px-3.5 text-xs font-semibold text-agrivive-primary transition-colors hover:bg-agrivive-mist">Investigate</Link> },
          ]}
          renderMobileCard={(u) => (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-neutral-900">{u.name}</p>
                  <p className="truncate text-xs text-neutral-600">{u.email}</p>
                </div>
                <AdminStatusBadge status={u.accountStatus} />
              </div>
              <p className="mt-2 text-xs capitalize text-neutral-600">{u.roles.join(", ")} · {u.inReviewReportCount} in-review · Joined {formatDate(u.createdAt)}</p>
              <Link href={`/admin/users/${u.id}`} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-agrivive-border bg-agrivive-wash text-xs font-semibold text-agrivive-primary hover:bg-agrivive-mist">Investigate</Link>
            </>
          )}
        />
      )}
    </div>
  );
}
