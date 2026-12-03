"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { getAdminDetail, updateAdmin } from "@/src/features/admin/api/superAdmin";
import type { AdminAccountSummary } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { AdminPermissionsCard } from "@/src/features/admin/components/AdminPermissionsCard";
import { AdminAccountActionsCard } from "@/src/features/admin/components/AdminAccountActionsCard";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

export default function SuperAdminAdminDetailPage() {
  const params = useParams<{ id: string }>();
  const adminId = params?.id ?? "";
  const { isSuperAdmin } = useAdminAuth();

  const [admin, setAdmin] = useState<AdminAccountSummary | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!isSuperAdmin || !adminId) return;
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getAdminDetail(adminId, signal);
        setAdmin(res.admin);
        if (!quiet) {
          setName(res.admin.name);
          setPhone(res.admin.phone ?? "");
        }
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load Admin account.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [isSuperAdmin, adminId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: isSuperAdmin && Boolean(adminId),
    needsUser: true,
    match: (event) =>
      (event.type === "admin.changed" && event.adminId === adminId) ||
      (event.type === "user.changed" && event.userId === adminId),
  });

  if (!isSuperAdmin) {
    return <AdminErrorState message="Only the Super Admin can view and manage Admin accounts." />;
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!admin) return;
    if (!name.trim()) {
      setSaveMessage({ kind: "err", text: "Name cannot be empty." });
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await updateAdmin(admin.id, {
        name: name.trim(),
        phone: phone.trim() || null,
      });
      setAdmin((prev) => (prev ? { ...prev, name: res.admin.name, phone: res.admin.phone } : prev));
      setSaveMessage({ kind: "ok", text: "Admin name and phone updated." });
    } catch (err) {
      setSaveMessage({ kind: "err", text: (err as Error)?.message || "Could not update Admin." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/admins"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-agrivive-primary hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>Back to Admin Accounts</span>
        </Link>
      </div>

      {loading ? (
        <AdminLoadingState label="Loading Admin details..." />
      ) : error || !admin ? (
        <AdminErrorState message={error || "Admin account not found."} onRetry={() => void load()} />
      ) : (
        <>
          <section className="rounded-2xl border border-agrivive-border bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold text-neutral-900">{admin.name}</h1>
                <p className="mt-1 text-sm text-neutral-600">
                  {admin.email} · Created {formatDateTime(admin.createdAt)}
                </p>
              </div>
              <AdminStatusBadge status={admin.accountStatus} />
            </div>

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-4 border-t border-agrivive-border pt-5">
              <h2 className="font-heading text-base font-bold text-neutral-900">
                Contact Details (Name &amp; Phone Only)
              </h2>

              {saveMessage ? (
                <p
                  role={saveMessage.kind === "err" ? "alert" : "status"}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                    saveMessage.kind === "ok"
                      ? "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]"
                      : "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]"
                  }`}
                >
                  {saveMessage.text}
                </p>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="admin-edit-name" className="block text-xs font-semibold text-neutral-800">
                    Full name
                  </label>
                  <input
                    id="admin-edit-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
                  />
                </div>

                <div>
                  <label htmlFor="admin-edit-phone" className="block text-xs font-semibold text-neutral-800">
                    Phone number
                  </label>
                  <input
                    id="admin-edit-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone number"
                    className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
                  />
                </div>

                <div>
                  <label htmlFor="admin-edit-email" className="block text-xs font-semibold text-neutral-800">
                    Email address (locked)
                  </label>
                  <input
                    id="admin-edit-email"
                    type="email"
                    disabled
                    value={admin.email}
                    className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-neutral-100 px-3.5 text-sm text-neutral-600"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={saving}
                  className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
                >
                  {saving ? "Saving..." : "Save Name & Phone"}
                </Button>
              </div>
            </form>
          </section>

          <AdminPermissionsCard
            adminId={admin.id}
            currentPermissions={admin.permissions}
            onUpdated={(next) => setAdmin((prev) => (prev ? { ...prev, permissions: next } : prev))}
          />

          <AdminAccountActionsCard admin={admin} onChanged={() => void load()} />
        </>
      )}
    </div>
  );
}
