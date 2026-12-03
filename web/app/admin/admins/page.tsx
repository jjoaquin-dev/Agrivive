"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listAdmins } from "@/src/features/admin/api/superAdmin";
import type { AdminAccountSummary } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
} from "@/src/features/admin/components/AdminStateViews";
import { CreateAdminModal } from "@/src/features/admin/components/CreateAdminModal";
import { PromoteBuyerModal } from "@/src/features/admin/components/PromoteBuyerModal";
import { formatDate } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

export default function SuperAdminAdminsListPage() {
  const { isSuperAdmin } = useAdminAuth();
  const [admins, setAdmins] = useState<AdminAccountSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [promoteOpen, setPromoteOpen] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!isSuperAdmin) return;
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await listAdmins({ status: statusFilter || undefined, search }, signal);
        setAdmins(res.admins);
        setTotal(res.total);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load Admin accounts.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [isSuperAdmin, statusFilter, search],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: isSuperAdmin,
    needsUser: true,
    match: (event) => event.type === "admin.changed" || event.type === "user.changed",
  });

  if (!isSuperAdmin) {
    return <AdminErrorState message="Only the Super Admin can view and manage Admin accounts." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-neutral-900">Admin Accounts</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Create Admins, promote active Buyers, manage contact details, and configure permissions ({total} total).
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setPromoteOpen(true)}
            className="min-h-11 rounded-xl bg-white px-4 text-xs font-semibold"
          >
            <UserCheck aria-hidden="true" className="mr-1.5 size-4 text-agrivive-primary" />
            Promote Active Buyer
          </Button>
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            <Plus aria-hidden="true" className="mr-1.5 size-4" />
            Create Admin
          </Button>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-agrivive-border bg-white p-4 sm:grid-cols-[1fr_200px]">
        <div>
          <label htmlFor="admin-search" className="block text-xs font-semibold text-neutral-700">
            Search by name, email, or phone
          </label>
          <input
            id="admin-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Admin accounts"
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
          />
        </div>
        <div>
          <label htmlFor="admin-status-filter" className="block text-xs font-semibold text-neutral-700">
            Account status
          </label>
          <select
            id="admin-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {loading ? (
        <AdminLoadingState label="Loading Admin accounts..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : admins.length === 0 ? (
        <AdminEmptyState
          title="No Admin accounts found"
          description="Create a new Admin account or promote an eligible active Buyer to start assigning moderation duties."
          action={
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
            >
              Create First Admin
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-agrivive-border bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-agrivive-border bg-agrivive-background text-xs font-semibold text-neutral-700">
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Permissions</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-agrivive-border">
              {admins.map((admin) => (
                <tr key={admin.id} className="hover:bg-agrivive-background/60">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-neutral-900">{admin.name}</p>
                    <p className="text-xs text-neutral-600">{admin.email}</p>
                  </td>
                  <td className="px-4 py-3.5 text-neutral-700">{admin.phone || "Not set"}</td>
                  <td className="px-4 py-3.5">
                    <AdminStatusBadge status={admin.accountStatus} />
                  </td>
                  <td className="px-4 py-3.5 text-xs text-neutral-700">
                    {admin.permissions.length === 0
                      ? "None (0)"
                      : `${admin.permissions.length} granted`}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-neutral-600">
                    {formatDate(admin.createdAt)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link
                      href={`/admin/admins/${admin.id}`}
                      className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border px-3.5 text-xs font-semibold text-agrivive-primary hover:bg-agrivive-background"
                    >
                      Manage Admin
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateAdminModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={() => void load()} />
      <PromoteBuyerModal open={promoteOpen} onClose={() => setPromoteOpen(false)} onPromoted={() => void load()} />
    </div>
  );
}
