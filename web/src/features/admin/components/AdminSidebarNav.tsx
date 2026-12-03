"use client";

import Link from "next/link";
import {
  Activity,
  ClipboardCheck,
  Flag,
  LayoutDashboard,
  ScrollText,
  Shield,
  Sliders,
  Users,
} from "lucide-react";
import type { AdminPermission } from "../types";

export function AdminSidebarNav({
  pathname,
  isSuperAdmin,
  hasPermission,
  hasAnyInvestigationPermission,
}: {
  pathname: string;
  isSuperAdmin: boolean;
  hasPermission: (perm: AdminPermission) => boolean;
  hasAnyInvestigationPermission: boolean;
}) {
  const operationalNav = [
    { href: "/admin", label: "Workspace Home", icon: LayoutDashboard, visible: true },
    { href: "/admin/performance", label: "Platform Metrics", icon: Activity, visible: true },
    {
      href: "/admin/accreditation",
      label: "Accreditation",
      icon: ClipboardCheck,
      visible: hasPermission("accreditation.review"),
    },
    {
      href: "/admin/reports",
      label: "Order Reports",
      icon: Flag,
      visible: hasPermission("reports.manage"),
    },
    {
      href: "/admin/users",
      label: "Buyers & Sellers",
      icon: Users,
      visible: hasAnyInvestigationPermission,
    },
  ].filter((item) => item.visible);

  const superAdminNav = isSuperAdmin
    ? [
        { href: "/admin/admins", label: "Admin Accounts", icon: Shield },
        { href: "/admin/features", label: "Feature Flags", icon: Sliders },
        { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
      ]
    : [];

  const isActiveHref = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="space-y-6">
      <div>
        <p className="px-3 text-xs font-semibold text-neutral-500">Moderation &amp; Review</p>
        <ul className="mt-2 space-y-1">
          {operationalNav.map((item) => {
            const Icon = item.icon;
            const active = isActiveHref(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-agrivive-primary text-white"
                      : "text-neutral-700 hover:bg-agrivive-background hover:text-agrivive-primary"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {superAdminNav.length > 0 ? (
        <div>
          <p className="px-3 text-xs font-semibold text-neutral-500">Super Admin</p>
          <ul className="mt-2 space-y-1">
            {superAdminNav.map((item) => {
              const Icon = item.icon;
              const active = isActiveHref(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-agrivive-primary text-white"
                        : "text-neutral-700 hover:bg-agrivive-background hover:text-agrivive-primary"
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
