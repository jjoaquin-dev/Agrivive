"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/src/lib/auth-client";
import { getAdminMe } from "@/src/features/admin/api/me";
import { BUYER_PROFILE_IMAGE_UPDATED_EVENT, getBuyerProfile } from "@/src/features/profile/api/profile";
import { BuyerAccountMenuDropdown } from "./BuyerAccountMenuDropdown";
import { ConfirmationModalComponent } from "./ConfirmationModalComponent";

export function BuyerAccountMenu({ onActionComplete }: { onActionComplete?: () => void }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [profileOpen, setProfileOpen] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const { data: session, isPending } = authClient.useSession();
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [profileImageFailed, setProfileImageFailed] = useState(false);
  const [mounted, setMounted] = useState(false);

  const sessionUser = session?.user as
    | { id: string; name?: string; email?: string; image?: string | null; role?: string[]; accountStatus?: string }
    | undefined;
  const roles = sessionUser?.role ?? [];
  const isAdminOrSuperAdmin = roles.includes("admin") || roles.includes("super_admin");
  const isPendingAccreditation = sessionUser?.accountStatus === "pending_accreditation";

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const userId = sessionUser?.id;
    const sessionImage = sessionUser?.image ?? null;
    if (!userId || isPendingAccreditation) {
      setProfileImage(sessionImage ?? null);
      return;
    }
    let cancelled = false;
    setProfileImage(sessionImage);
    const loadImage = isAdminOrSuperAdmin
      ? getAdminMe().then((res) => res.account.image)
      : getBuyerProfile().then((res) => res.account.image);
    loadImage
      .then((img) => { if (!cancelled) setProfileImage(img); })
      .catch(() => { if (!cancelled) setProfileImage(sessionImage); });
    return () => { cancelled = true; };
  }, [sessionUser?.id, sessionUser?.image, isAdminOrSuperAdmin, isPendingAccreditation]);

  useEffect(() => { setProfileImageFailed(false); }, [profileImage]);

  useEffect(() => {
    const handleProfileUpdate = (e: Event) => {
      const url = (e as CustomEvent<string | null>).detail;
      if (url !== undefined) setProfileImage(url ?? null);
    };
    window.addEventListener(BUYER_PROFILE_IMAGE_UPDATED_EVENT, handleProfileUpdate);
    return () => window.removeEventListener(BUYER_PROFILE_IMAGE_UPDATED_EVENT, handleProfileUpdate);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const closeOnOutside = (e: PointerEvent) => {
      if (!profileMenuRef.current?.contains(e.target as Node)) setProfileOpen(false);
    };
    const closeOnEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEsc);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEsc);
    };
  }, [profileOpen]);

  async function signOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      setShowSignOutModal(false);
      setProfileOpen(false);
      onActionComplete?.();
      router.replace(pathname.startsWith("/admin") ? "/login" : "/marketplace");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!mounted || isPending) {
    return <span className="h-10 w-10 animate-pulse rounded-full bg-muted sm:w-24 sm:rounded-xl" aria-label="Checking account" />;
  }

  if (sessionUser) {
    return (
      <div ref={profileMenuRef} className="relative">
        <Button
          type="button"
          variant="ghost"
          className="buyer-account-pill flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-2.5 max-sm:border-0 max-sm:bg-transparent max-sm:px-0 max-sm:hover:bg-transparent"
          aria-label="Open account menu"
          aria-expanded={profileOpen}
          aria-haspopup="menu"
          aria-controls="buyer-profile-menu"
          onClick={() => setProfileOpen((open) => !open)}
        >
          {profileImage && !profileImageFailed ? (
            <img
              src={profileImage}
              width={28}
              height={28}
              alt={`Profile photo for ${sessionUser.name || "user"}`}
              className="size-7 rounded-full object-cover ring-2 ring-primary/25"
              onError={() => setProfileImageFailed(true)}
            />
          ) : (
            <span className="flex size-7 items-center justify-center rounded-full bg-white text-agrivive-primary ring-1 ring-primary/20">
              <User aria-hidden="true" className="size-4" />
            </span>
          )}
          <span className="hidden max-w-28 truncate text-xs font-semibold sm:inline">
            {sessionUser.name || "Account"}
          </span>
        </Button>

        {profileOpen ? (
          <BuyerAccountMenuDropdown
            displayName={sessionUser.name || sessionUser.email || "Account"}
            isAdminOrSuperAdmin={isAdminOrSuperAdmin}
            isPendingAccreditation={isPendingAccreditation}
            onNavigate={() => { setProfileOpen(false); onActionComplete?.(); }}
            onSignOutClick={() => { setProfileOpen(false); setShowSignOutModal(true); }}
          />
        ) : null}

        <ConfirmationModalComponent
          open={showSignOutModal}
          onClose={() => setShowSignOutModal(false)}
          onConfirm={signOut}
          loading={signingOut}
          variant="destructive"
          title="Sign Out"
          description="Are you sure you want to sign out of your account?"
          confirmLabel="Sign out"
          cancelLabel="No"
        />
      </div>
    );
  }

  return (
    <div className="hidden items-center gap-2 lg:flex">
      <Link
        href="/login"
        className="buyer-guest-signin inline-flex min-h-10 items-center whitespace-nowrap rounded-xl px-3.5 text-xs font-semibold text-agrivive-muted hover:bg-agrivive-background hover:text-agrivive-primary"
      >
        Sign in
      </Link>
      <Link
        href="/signup"
        className="buyer-guest-register inline-flex min-h-10 items-center rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white shadow-sm transition-[background-color,transform] hover:bg-agrivive-primaryPressed active:scale-[0.98]"
      >
        Register
      </Link>
    </div>
  );
}
