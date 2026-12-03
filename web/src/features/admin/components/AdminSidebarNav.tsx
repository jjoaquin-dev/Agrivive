"use client";

import Link from "next/link";
import {
  Activity,
  ClipboardCheck,
  Flag,
  LayoutDashboard,
  ScrollText,
  Settings,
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

  const navItemClass = (active: boolean) =>
    `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
      active
        ? "bg-agrivive-mist text-agrivive-forest shadow-[inset_3px_0_0_#457D00]"
        : "text-neutral-700 hover:bg-agrivive-background hover:text-agrivive-primary"
    }`;

  return (
    <div className="space-y-5">
      <div>
        <p className="px-3 text-xs font-semibold text-neutral-600">Moderation &amp; Review</p>
        <ul className="mt-2 space-y-1">
          {operationalNav.map((item) => {
            const Icon = item.icon;
            const active = isActiveHref(item.href);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined} className={navItemClass(active)}>
                  <Icon aria-hidden="true" className={`size-4 shrink-0 ${active ? "text-agrivive-primary" : "text-neutral-500"}`} />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {superAdminNav.length > 0 ? (
        <div>
          <p className="px-3 text-xs font-semibold text-neutral-600">Super Admin</p>
          <ul className="mt-2 space-y-1">
            {superAdminNav.map((item) => {
              const Icon = item.icon;
              const active = isActiveHref(item.href);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className={navItemClass(active)}>
                    <Icon aria-hidden="true" className={`size-4 shrink-0 ${active ? "text-agrivive-primary" : "text-neutral-500"}`} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="border-t border-agrivive-border pt-4">
        <Link
          href="/admin/profile"
          aria-current={isActiveHref("/admin/profile") ? "page" : undefined}
          className={navItemClass(isActiveHref("/admin/profile"))}
        >
          <Settings
            aria-hidden="true"
            className={`size-4 shrink-0 ${isActiveHref("/admin/profile") ? "text-agrivive-primary" : "text-neutral-500"}`}
          />
          <span>Profile &amp; settings</span>
        </Link>
      </div>
    </div>
  );
}
