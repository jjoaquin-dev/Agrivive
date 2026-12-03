"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { listAdmins } from "@/src/features/admin/api/superAdmin";
import { AdminFilterBar } from "@/src/features/admin/components/AdminFilterBar";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminResponsiveList } from "@/src/features/admin/components/AdminResponsiveList";
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { CreateAdminModal } from "@/src/features/admin/components/CreateAdminModal";
import { PromoteBuyerModal } from "@/src/features/admin/components/PromoteBuyerModal";
import type { AdminAccountSummary } from "@/src/features/admin/types";
import { formatDate } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

const ADMIN_STATUS_TABS = [
  { label: "All", value: "" },
  { label: "Active", value: "active" },
  { label: "Suspended", value: "suspended" },
  { label: "Deactivated", value: "deactivated" },
];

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
      <AdminPageHeader
        title="Admin Accounts"
        description="Create Admins, promote active Buyers, manage contact details, and configure permissions."
        badge={<span className="rounded-full border border-agrivive-border bg-agrivive-wash px-3 py-0.5 text-xs font-semibold tabular-nums text-neutral-700">{total} total</span>}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => setPromoteOpen(true)} className="min-h-11 cursor-pointer rounded-xl bg-white px-4 text-xs font-semibold">
              <UserCheck aria-hidden="true" className="mr-1.5 size-4 text-agrivive-primary" />
              Promote Active Buyer
            </Button>
            <Button type="button" onClick={() => setCreateOpen(true)} className="min-h-11 cursor-pointer rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed">
              <Plus aria-hidden="true" className="mr-1.5 size-4" />
              Create Admin
            </Button>
          </>
        }
      />

      <AdminFilterBar
        searchId="admin-search"
        searchLabel="Search by name, email, or phone"
        searchPlaceholder="Search Admin accounts"
        searchValue={search}
        onSearchChange={setSearch}
        quickTabs={ADMIN_STATUS_TABS}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        hasActiveFilters={Boolean(search || statusFilter)}
        onClearFilters={() => { setSearch(""); setStatusFilter(""); }}
      />

      {loading ? (
        <AdminLoadingState label="Loading Admin accounts..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={() => void load()} />
      ) : admins.length === 0 ? (
        <AdminEmptyState
          title="No Admin accounts found"
          description="Create a new Admin account or promote an eligible active Buyer to start assigning moderation duties."
          action={<Button type="button" onClick={() => setCreateOpen(true)} className="min-h-11 cursor-pointer rounded-xl bg-agrivive-primary px-4 text-sm font-semibold text-white hover:bg-agrivive-primaryPressed">Create First Admin</Button>}
        />
      ) : (
        <AdminResponsiveList
          rows={admins}
          getKey={(admin) => admin.id}
          columns={[
            { key: "admin", header: "Admin", render: (admin) => (<><p className="font-semibold text-neutral-900">{admin.name}</p><p className="text-xs text-neutral-600">{admin.email}</p></>) },
            { key: "phone", header: "Phone", render: (admin) => <span className="text-neutral-700">{admin.phone || "Not set"}</span> },
            { key: "status", header: "Status", render: (admin) => <AdminStatusBadge status={admin.accountStatus} /> },
            { key: "permissions", header: "Permissions", render: (admin) => <span className="text-xs tabular-nums text-neutral-700">{admin.permissions.length === 0 ? "None (0)" : `${admin.permissions.length} granted`}</span> },
            { key: "created", header: "Created", render: (admin) => <span className="text-xs tabular-nums text-neutral-600">{formatDate(admin.createdAt)}</span> },
            { key: "action", header: "Manage", align: "right", render: (admin) => <Link href={`/admin/admins/${admin.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border bg-white px-3.5 text-xs font-semibold text-agrivive-primary transition-colors hover:bg-agrivive-mist">Manage Admin</Link> },
          ]}
          renderMobileCard={(admin) => (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-neutral-900">{admin.name}</p>
                  <p className="truncate text-xs text-neutral-600">{admin.email}</p>
                </div>
                <AdminStatusBadge status={admin.accountStatus} />
              </div>
              <p className="mt-2 text-xs text-neutral-600">{admin.permissions.length} permissions · {admin.phone || "No phone"} · {formatDate(admin.createdAt)}</p>
              <Link href={`/admin/admins/${admin.id}`} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-agrivive-border bg-agrivive-wash text-xs font-semibold text-agrivive-primary hover:bg-agrivive-mist">Manage Admin</Link>
            </>
          )}
        />
      )}

      <CreateAdminModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={() => void load()} />
      <PromoteBuyerModal open={promoteOpen} onClose={() => setPromoteOpen(false)} onPromoted={() => void load()} />
    </div>
  );
}
