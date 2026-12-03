"use client";

import Link from "next/link";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { ALL_ADMIN_PERMISSIONS } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { formatDateTime } from "@/src/lib/format";

export default function AdminWorkspaceHomePage() {
  const {
    me,
    isSuperAdmin,
    hasPermission,
    hasAnyInvestigationPermission,
    isFeatureEnabled,
  } = useAdminAuth();

  if (!me) return null;

  const accreditationOn = isFeatureEnabled("accreditation");

  const availableQueues = [
    {
      href: "/admin/accreditation",
      title: "Review Accreditation Applications",
      detail: accreditationOn
        ? "Inspect government IDs and approve or reject Buyer and Seller registrations."
        : isSuperAdmin
          ? "Accreditation flag is currently disabled for registration. Super Admin bypass lets you inspect past applications."
          : "Accreditation is currently disabled by Super Admin.",
      visible: hasPermission("accreditation.review"),
    },
    {
      href: "/admin/reports",
      title: "Manage Order Reports",
      detail: "Inspect buyer and seller allegations, review attached evidence, and move cases into in_review.",
      visible: hasPermission("reports.manage"),
    },
    {
      href: "/admin/users",
      title: "Investigate & Moderate Users",
      detail: "View Buyer and Seller standing, moderation history, and apply permitted actions on accounts with an in_review report.",
      visible: hasAnyInvestigationPermission,
    },
    {
      href: "/admin/admins",
      title: "Manage Admin Accounts & Permissions",
      detail: "Create Admins, promote active Buyers, trigger password resets, revoke access, or update permissions.",
      visible: isSuperAdmin,
    },
    {
      href: "/admin/features",
      title: "System Feature Flags",
      detail: "Switch platform registration between document review (accreditation) and email OTP.",
      visible: isSuperAdmin,
    },
    {
      href: "/admin/audit-logs",
      title: "System Audit Trail",
      detail: "Inspect append-only records of every administrative and moderation action.",
      visible: isSuperAdmin,
    },
  ].filter((q) => q.visible);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-agrivive-border bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold text-neutral-900">
              {isSuperAdmin ? "Super Admin Governance Workspace" : "Admin Moderation Workspace"}
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Signed in as {me.account.name} ({me.account.email}). Member since {formatDateTime(me.account.createdAt)}.
            </p>
          </div>
          <AdminStatusBadge status={me.account.accountStatus} />
        </div>

        <div className="mt-5 grid gap-4 border-t border-agrivive-border pt-5 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold text-neutral-600">Granted Permissions</h2>
            {me.permissions.length === 0 ? (
              <p className="mt-1.5 text-sm text-neutral-700">
                No operational permissions granted yet. Ask the Super Admin to assign permissions to your account.
              </p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-2">
                {ALL_ADMIN_PERMISSIONS.filter((p) => me.permissions.includes(p.key)).map((perm) => (
                  <li
                    key={perm.key}
                    className="rounded-lg border border-agrivive-border bg-agrivive-background px-2.5 py-1 text-xs font-semibold text-neutral-800"
                  >
                    {perm.label} ({perm.key})
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2 className="text-xs font-semibold text-neutral-600">Current Feature States</h2>
            <div className="mt-2 space-y-2">
              {me.features.map((flag) => (
                <div
                  key={flag.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-agrivive-border bg-agrivive-background px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 capitalize">{flag.key}</p>
                    <p className="text-xs text-neutral-600">
                      {flag.enabled ? "Document review required on registration" : "Email OTP verification active"}
                    </p>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                      flag.enabled
                        ? "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]"
                        : "border-[#D4D4D8] bg-[#F4F4F5] text-[#3F3F46]"
                    }`}
                  >
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="queues-heading">
        <h2 id="queues-heading" className="font-heading text-lg font-bold text-neutral-900">
          Available Work Queues
        </h2>
        {availableQueues.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-agrivive-border bg-white p-6">
            <p className="text-sm text-neutral-700">
              Your account currently has read-only access to Platform Metrics and the Public Marketplace. Operational queues appear here as soon as the Super Admin grants permissions.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/admin/performance"
                className="inline-flex min-h-11 items-center rounded-xl bg-agrivive-primary px-4 text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
              >
                Open Platform Metrics
              </Link>
              <Link
                href="/marketplace"
                className="inline-flex min-h-11 items-center rounded-xl border border-agrivive-border bg-white px-4 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
              >
                Browse Public Marketplace
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {availableQueues.map((queue) => (
              <Link
                key={queue.href}
                href={queue.href}
                className="flex flex-col justify-between rounded-2xl border border-agrivive-border bg-white p-5 transition-colors hover:border-agrivive-primary"
              >
                <div>
                  <h3 className="font-heading text-base font-bold text-neutral-900">{queue.title}</h3>
                  <p className="mt-1.5 text-sm text-neutral-600">{queue.detail}</p>
                </div>
                <span className="mt-4 inline-flex text-sm font-semibold text-agrivive-primary">
                  Open queue
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
