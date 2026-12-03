"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Store, X } from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { BuyerAccountMenu } from "@/src/components/BuyerAccountMenu";
import { ConfirmationModalComponent } from "@/src/components/ConfirmationModalComponent";
import { useAdminAuth } from "../AdminAuthProvider";
import { AdminAccessDeniedView } from "./AdminAccessDeniedView";
import { AdminSidebarNav } from "./AdminSidebarNav";
import { AdminErrorState, AdminLoadingState } from "./AdminStateViews";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/admin";
  const router = useRouter();
  const {
    me,
    loading,
    error,
    unauthorized,
    accessDenied,
    isSuperAdmin,
    hasPermission,
    hasAnyInvestigationPermission,
    refreshMe,
  } = useAdminAuth();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (unauthorized) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [unauthorized, pathname, router]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      setConfirmSignOut(false);
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (loading || unauthorized) {
    return (
      <div className="min-h-screen bg-agrivive-background p-6 sm:p-10">
        <div className="mx-auto max-w-3xl">
          <AdminLoadingState label="Verifying administrator credentials..." />
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <>
        <AdminAccessDeniedView
          message={error || "Your signed-in account does not have administrator access."}
          onSignOutClick={() => setConfirmSignOut(true)}
        />
        <ConfirmationModalComponent
          open={confirmSignOut}
          onClose={() => setConfirmSignOut(false)}
          onConfirm={handleSignOut}
          loading={signingOut}
          variant="destructive"
          title="Sign out"
          description="Sign out so you can sign in with an administrator account?"
          confirmLabel="Sign out"
          cancelLabel="Stay signed in"
        />
      </>
    );
  }

  if (error || !me) {
    return (
      <main className="min-h-screen bg-agrivive-background p-6 sm:p-10">
        <div className="mx-auto max-w-2xl">
          <AdminErrorState message={error || "Could not load administrator portal."} onRetry={refreshMe} />
        </div>
      </main>
    );
  }

  const initials = (me.account.name || me.account.email || "A")
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebarIdentity = (
    <div className="mb-4 flex items-center gap-3 border-b border-agrivive-border pb-3">
      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-agrivive-mist font-heading text-xs font-bold text-agrivive-primary">
        {me.account.image ? (
          <img src={me.account.image} alt="" className="size-full object-cover" />
        ) : (
          initials
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-neutral-900">{me.account.name}</p>
        <p className="truncate text-xs text-neutral-600">{me.account.email}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-agrivive-background text-agrivive-text">
      <header data-tone="green" className="sticky top-0 z-40 border-b border-agrivive-primary bg-agrivive-primary text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/25 lg:hidden"
            >
              {mobileNavOpen ? <X aria-hidden="true" className="size-4" /> : <Menu aria-hidden="true" className="size-4" />}
              <span>Menu</span>
            </button>
            <Link href="/admin" className="flex items-center gap-2.5">
              <Image src="/brand/agrivive-logo-full-white.png" alt="Agrivive" width={120} height={34} className="h-[30px] w-auto object-contain sm:h-[36px]" priority />
              <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-semibold text-white">
                {isSuperAdmin ? "Super Admin" : "Admin"}
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/marketplace" aria-label="Public Marketplace" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/25">
              <Store aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">Public Marketplace</span>
            </Link>
            <BuyerAccountMenu onActionComplete={() => setMobileNavOpen(false)} />
          </div>
        </div>
      </header>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setMobileNavOpen(false)}>
          <nav
            aria-label="Admin navigation"
            className="h-full w-72 max-w-[85vw] overflow-y-auto border-r border-agrivive-border bg-white p-4 pt-20"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarIdentity}
            <AdminSidebarNav
              pathname={pathname}
              isSuperAdmin={isSuperAdmin}
              hasPermission={hasPermission}
              hasAnyInvestigationPermission={hasAnyInvestigationPermission}
            />
          </nav>
        </div>
      ) : null}

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:py-8">
        <aside className="hidden lg:block">
          <nav aria-label="Admin sidebar" className="sticky top-24 rounded-2xl border border-agrivive-border bg-white p-4 shadow-[0_4px_20px_rgba(20,35,26,0.05)]">
            {sidebarIdentity}
            <AdminSidebarNav
              pathname={pathname}
              isSuperAdmin={isSuperAdmin}
              hasPermission={hasPermission}
              hasAnyInvestigationPermission={hasAnyInvestigationPermission}
            />
          </nav>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
