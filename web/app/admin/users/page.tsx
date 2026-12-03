"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listUsers } from "@/src/features/admin/api/users";
import type { AccountStatus, ModeratableUserRow } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from "@/src/features/admin/components/AdminStateViews";
import { formatDate } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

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
    return (
      <AdminErrorState message="Your Admin account needs reports.manage, users.warn, users.suspend, or users.block to inspect users." />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-neutral-900">Buyers &amp; Sellers</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Investigate Buyer and Seller accounts, review moderation history, and apply permitted moderation actions ({total} matching). Admins and the Super Admin are excluded.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-agrivive-border bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="user-search" className="block text-xs font-semibold text-neutral-700">
              Search name, email, or phone
            </label>
            <input
              id="user-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Buyers and Sellers"
              className="mt-1 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
            />
          </div>
          <div>
            <label htmlFor="user-role" className="block text-xs font-semibold text-neutral-700">
              Role
            </label>
            <select
              id="user-role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as "" | "buyer" | "seller")}
              className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
            >
              <option value="">Buyers &amp; Sellers</option>
              <option value="buyer">Buyers</option>
              <option value="seller">Sellers</option>
            </select>
          </div>
          <div>
            <label htmlFor="user-status" className="block text-xs font-semibold text-neutral-700">
              Account status
            </label>
            <select
              id="user-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "" | AccountStatus)}
              className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="pending_accreditation">Pending accreditation</option>
              <option value="suspended">Suspended</option>
              <option value="blocked">Blocked</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>
        </div>

        <label htmlFor="user-inreview-only" className="inline-flex min-h-11 items-center gap-2.5 text-xs font-semibold text-neutral-800">
          <input
            id="user-inreview-only"
            type="checkbox"
            checked={onlyInReview}
            onChange={(e) => setOnlyInReview(e.target.checked)}
            className="size-4 accent-agrivive-primary"
          />
          <span>Only show users with an open in_review report</span>
        </label>
      </div>

      {loading ? (
        <AdminLoadingState label="Loading Buyer and Seller accounts..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : users.length === 0 ? (
        <AdminEmptyState
          title="No matching Buyer or Seller accounts"
          description="Clear one of the active filters to view all marketplace Buyers and Sellers."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-agrivive-border bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-agrivive-border bg-agrivive-background text-xs font-semibold text-neutral-700">
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Roles</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">In-Review Reports</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Investigate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-agrivive-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-agrivive-background/60">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-neutral-900">{u.name}</p>
                    <p className="text-xs text-neutral-600">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5 capitalize text-neutral-800">{u.roles.join(", ")}</td>
                  <td className="px-4 py-3.5">
                    <AdminStatusBadge status={u.accountStatus} />
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-neutral-800">
                    {u.inReviewReportCount > 0 ? (
                      <span className="rounded-md border border-[#93C5FD] bg-[#EFF6FF] px-2 py-0.5 text-[#1E40AF]">
                        {u.inReviewReportCount} in review
                      </span>
                    ) : (
                      <span className="text-neutral-500">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-neutral-600">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-background"
                    >
                      Investigate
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
