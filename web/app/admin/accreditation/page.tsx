"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listAccreditation } from "@/src/features/admin/api/accreditation";
import type { AccreditationApplicationRow } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from "@/src/features/admin/components/AdminStateViews";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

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
          {
            status: statusFilter || undefined,
            targetRole: roleFilter || undefined,
            search,
          },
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

  if (!canReview) {
    return <AdminErrorState message="Your Admin account does not have the accreditation.review permission." />;
  }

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
      <div>
        <h1 className="font-heading text-2xl font-bold text-neutral-900">Accreditation Applications</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Review Buyer and Seller identity documents and approve or reject registration applications ({total} matching).
        </p>
      </div>

      {!flagEnabled && isSuperAdmin ? (
        <div className="rounded-2xl border border-[#F5D08A] bg-[#FEF3C7]/60 px-4 py-3 text-xs font-semibold text-[#92400E]">
          Accreditation registration is currently disabled (Email OTP active). You are viewing this queue using Super Admin feature-flag bypass.
        </div>
      ) : null}

      <div className="grid gap-3 rounded-2xl border border-agrivive-border bg-white p-4 sm:grid-cols-3">
        <div>
          <label htmlFor="acc-search" className="block text-xs font-semibold text-neutral-700">
            Applicant name or email
          </label>
          <input
            id="acc-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search applicants"
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
          />
        </div>
        <div>
          <label htmlFor="acc-status" className="block text-xs font-semibold text-neutral-700">
            Application status
          </label>
          <select
            id="acc-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div>
          <label htmlFor="acc-role" className="block text-xs font-semibold text-neutral-700">
            Target role
          </label>
          <select
            id="acc-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
          >
            <option value="">Buyer &amp; Seller</option>
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
          </select>
        </div>
      </div>

      {loading ? (
        <AdminLoadingState label="Loading accreditation applications..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : apps.length === 0 ? (
        <AdminEmptyState
          title="No matching accreditation applications"
          description="Submitted Buyer and Seller accreditation applications appear here for document review."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-agrivive-border bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-agrivive-border bg-agrivive-background text-xs font-semibold text-neutral-700">
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-agrivive-border">
              {apps.map((app) => (
                <tr key={app.id} className="hover:bg-agrivive-background/60">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-neutral-900">{app.applicantName}</p>
                    <p className="text-xs text-neutral-600">{app.applicantEmail}</p>
                  </td>
                  <td className="px-4 py-3.5 capitalize text-neutral-800">{app.targetRole}</td>
                  <td className="px-4 py-3.5">
                    <AdminStatusBadge status={app.status} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-neutral-600">{formatDateTime(app.createdAt)}</td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/admin/accreditation/${app.id}`}
                      className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-background"
                    >
                      Inspect Application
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
