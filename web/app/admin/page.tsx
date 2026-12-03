"use client";

import Link from "next/link";
import {
  Activity,
  ChevronRight,
  ClipboardCheck,
  Flag,
  ScrollText,
  Shield,
  Sliders,
  Users,
} from "lucide-react";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { ALL_ADMIN_PERMISSIONS } from "@/src/features/admin/types";
import { formatDateTime } from "@/src/lib/format";

export default function AdminWorkspaceHomePage() {
  const { me, isSuperAdmin, hasPermission, hasAnyInvestigationPermission, isFeatureEnabled } = useAdminAuth();

  if (!me) return null;

  const accreditationOn = isFeatureEnabled("accreditation");

  const availableQueues = [
    { href: "/admin/accreditation", title: "Accreditation Applications", tag: "accreditation.review", icon: ClipboardCheck, detail: accreditationOn ? "Inspect government IDs and approve or reject Buyer and Seller registrations." : isSuperAdmin ? "Accreditation flag is off for registration. Super Admin bypass lets you inspect past applications." : "Accreditation is currently disabled by Super Admin.", visible: hasPermission("accreditation.review") },
    { href: "/admin/reports", title: "Order Reports", tag: "reports.manage", icon: Flag, detail: "Inspect buyer and seller allegations, review attached evidence, and move cases into review.", visible: hasPermission("reports.manage") },
    { href: "/admin/users", title: "Buyers & Sellers", tag: "investigation", icon: Users, detail: "View Buyer and Seller standing, moderation history, and apply permitted account actions.", visible: hasAnyInvestigationPermission },
    { href: "/admin/admins", title: "Admin Accounts", tag: "super_admin", icon: Shield, detail: "Create Admins, promote active Buyers, trigger password resets, revoke access, or update permissions.", visible: isSuperAdmin },
    { href: "/admin/features", title: "System Feature Flags", tag: "super_admin", icon: Sliders, detail: "Switch platform registration between document review (accreditation) and email OTP.", visible: isSuperAdmin },
    { href: "/admin/audit-logs", title: "System Audit Trail", tag: "super_admin", icon: ScrollText, detail: "Inspect append-only records of every administrative and moderation action.", visible: isSuperAdmin },
  ].filter((q) => q.visible);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isSuperAdmin ? "Super Admin Governance Workspace" : "Admin Moderation Workspace"}
        description={`Signed in as ${me.account.name} (${me.account.email}) · Member since ${formatDateTime(me.account.createdAt)}`}
        badge={<AdminStatusBadge status={me.account.accountStatus} />}
        actions={
          <Link
            href="/admin/performance"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-agrivive-border bg-white px-4 text-xs font-semibold text-neutral-800 transition-colors hover:bg-agrivive-background"
          >
            <Activity aria-hidden="true" className="size-4 text-agrivive-primary" />
            <span>Platform Metrics</span>
          </Link>
        }
      />

      <section aria-labelledby="queues-heading">
        <div className="flex items-baseline justify-between">
          <h2 id="queues-heading" className="font-heading text-lg font-bold text-neutral-900">
            Work Queues
          </h2>
          <span className="text-xs font-semibold text-neutral-600">{availableQueues.length} available</span>
        </div>

        {availableQueues.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-agrivive-border bg-white p-6 shadow-[0_2px_10px_rgba(20,35,26,0.03)]">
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
            {availableQueues.map((queue) => {
              const Icon = queue.icon;
              return (
                <Link
                  key={queue.href}
                  href={queue.href}
                  className="group flex flex-col justify-between rounded-2xl border border-agrivive-border bg-white p-5 shadow-[0_2px_10px_rgba(20,35,26,0.03)] transition-all hover:border-agrivive-primary hover:shadow-[0_6px_20px_rgba(20,35,26,0.06)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-agrivive-mist text-agrivive-primary">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className="rounded-md border border-agrivive-border bg-agrivive-wash px-2 py-0.5 text-xs font-medium text-neutral-600">
                        {queue.tag}
                      </span>
                    </div>
                    <h3 className="mt-3.5 font-heading text-base font-bold text-neutral-900 group-hover:text-agrivive-primary">
                      {queue.title}
                    </h3>
                    <p className="mt-1 text-sm text-neutral-600">{queue.detail}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-agrivive-primary">
                    <span>Open queue</span>
                    <ChevronRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-4 rounded-2xl border border-agrivive-border bg-white p-5 shadow-[0_2px_10px_rgba(20,35,26,0.03)] sm:grid-cols-2 sm:p-6">
        <div>
          <h2 className="text-xs font-semibold text-neutral-600">Granted Permissions</h2>
          {me.permissions.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-700">
              No operational permissions granted yet. Ask the Super Admin to assign permissions to your account.
            </p>
          ) : (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {ALL_ADMIN_PERMISSIONS.filter((p) => me.permissions.includes(p.key)).map((perm) => (
                <li
                  key={perm.key}
                  className="rounded-xl border border-agrivive-border bg-agrivive-wash px-3 py-1.5 text-xs font-semibold text-neutral-800"
                >
                  {perm.label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className="text-xs font-semibold text-neutral-600">Current Feature States</h2>
          <div className="mt-2.5 space-y-2">
            {me.features.map((flag) => (
              <div
                key={flag.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-agrivive-border bg-agrivive-wash px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-semibold capitalize text-neutral-900">{flag.key}</p>
                  <p className="text-xs text-neutral-600">
                    {flag.enabled ? "Document review required on registration" : "Email OTP verification active"}
                  </p>
                </div>
                <AdminStatusBadge status={flag.enabled ? "active" : "deactivated"} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
