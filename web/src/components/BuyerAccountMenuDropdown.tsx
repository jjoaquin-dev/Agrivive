"use client";

import Link from "next/link";
import { ClipboardCheck, Heart, LogOut, Package, Settings, Shield, User } from "lucide-react";

const menuItemClass =
  "group flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-agrivive-primary/10 hover:text-agrivive-primary";

export function BuyerAccountMenuDropdown({
  displayName,
  isAdminOrSuperAdmin,
  isPendingAccreditation,
  onNavigate,
  onSignOutClick,
}: {
  displayName: string;
  isAdminOrSuperAdmin: boolean;
  isPendingAccreditation: boolean;
  onNavigate: () => void;
  onSignOutClick: () => void;
}) {
  return (
    <div
      id="buyer-profile-menu"
      role="menu"
      className="absolute right-0 top-full z-50 mt-2.5 w-56 sm:w-60 overflow-hidden rounded-2xl border border-neutral-100 bg-white p-2 shadow-md"
    >
      <div className="truncate border-b border-neutral-100 px-3.5 py-2 text-xs font-semibold text-neutral-600 select-none">
        {displayName}
      </div>

      <div className="mt-1 flex flex-col gap-0.5">
        {isAdminOrSuperAdmin ? (
          <>
            <Link href="/admin" role="menuitem" onClick={onNavigate} className={`${menuItemClass} text-neutral-800`}>
              <Shield aria-hidden="true" className="size-4 shrink-0 text-agrivive-primary" />
              <span>Admin Workspace</span>
            </Link>
            <Link href="/admin/profile" role="menuitem" onClick={onNavigate} className={menuItemClass}>
              <Settings aria-hidden="true" className="size-4 shrink-0 text-neutral-500 group-hover:text-agrivive-primary" />
              <span>Profile &amp; settings</span>
            </Link>
          </>
        ) : isPendingAccreditation ? (
          <Link href="/accreditation" role="menuitem" onClick={onNavigate} className={`${menuItemClass} text-neutral-800`}>
            <ClipboardCheck aria-hidden="true" className="size-4 shrink-0 text-agrivive-primary" />
            <span>Accreditation Status</span>
          </Link>
        ) : (
          <>
            <Link href="/orders" role="menuitem" onClick={onNavigate} className={menuItemClass}>
              <Package aria-hidden="true" className="size-4 shrink-0 text-neutral-500 group-hover:text-agrivive-primary" />
              <span>All Orders</span>
            </Link>
            <Link
              href="/favorites"
              role="menuitem"
              onClick={onNavigate}
              className="group flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-agrivive-terracotta/10 hover:text-amber-700"
            >
              <Heart aria-hidden="true" className="size-4 shrink-0 text-neutral-500 group-hover:text-agrivive-terracotta" />
              <span>Favorites</span>
            </Link>
            <Link href="/profile" role="menuitem" onClick={onNavigate} className={menuItemClass}>
              <User aria-hidden="true" className="size-4 shrink-0 text-neutral-500 group-hover:text-agrivive-primary" />
              <span>Profile &amp; settings</span>
            </Link>
          </>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={onSignOutClick}
          className="group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-neutral-700 transition-colors hover:bg-red-50 hover:text-destructive"
        >
          <LogOut aria-hidden="true" className="size-4 shrink-0 text-neutral-500 group-hover:text-destructive" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
