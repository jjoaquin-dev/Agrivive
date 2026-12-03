"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, ShieldCheck, User } from "lucide-react";
import { authClient } from "@/src/lib/auth-client";
import { ProfilePictureCard } from "@/src/features/profile/components/ProfilePictureCard";
import { ProfileSecurityCard } from "@/src/features/profile/components/ProfileSecurityCard";
import { ProfileTwoFactorCard } from "@/src/features/profile/components/ProfileTwoFactorCard";
import { useAdminAuth } from "../AdminAuthProvider";
import { deleteAdminAvatar, uploadAdminAvatar } from "../api/me";
import { AdminBasicInfoCard } from "./AdminBasicInfoCard";

type AdminProfileTab = "profile" | "security";

export function AdminProfileView() {
  const router = useRouter();
  const { me, isSuperAdmin, refreshMe } = useAdminAuth();
  const [tab, setTab] = useState<AdminProfileTab>("profile");
  const [imageOverride, setImageOverride] = useState<string | null | undefined>(undefined);

  if (!me) return null;

  const account = me.account;
  const imageUrl = imageOverride === undefined ? account.image : imageOverride;
  const initials = (account.name || account.email || "A")
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-agrivive-border bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold text-neutral-900">Profile &amp; Settings</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-green-700">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              {isSuperAdmin ? "Super Admin" : "Admin"}
            </span>
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            Manage your profile photo, contact details, password, and two-factor authentication.
          </p>
        </div>

        <div className="flex gap-2" role="tablist" aria-label="Profile sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "profile"}
            onClick={() => setTab("profile")}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary ${
              tab === "profile"
                ? "bg-agrivive-primary text-white"
                : "border border-agrivive-border bg-white text-neutral-700 hover:bg-neutral-50"
            }`}
          >
            <User aria-hidden="true" className="size-4" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "security"}
            onClick={() => setTab("security")}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-agrivive-primary ${
              tab === "security"
                ? "bg-agrivive-primary text-white"
                : "border border-agrivive-border bg-white text-neutral-700 hover:bg-neutral-50"
            }`}
          >
            <KeyRound aria-hidden="true" className="size-4" />
            <span>Security &amp; 2FA</span>
          </button>
        </div>
      </div>

      {tab === "profile" ? (
        <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)] xl:items-start">
          <ProfilePictureCard
            imageUrl={imageUrl}
            initials={initials}
            name={account.name}
            subtitle="Shown in your account menu across the admin workspace and marketplace."
            uploadAvatar={uploadAdminAvatar}
            removeAvatar={deleteAdminAvatar}
            onAvatarUploaded={async (nextUrl) => {
              setImageOverride(nextUrl);
              await Promise.all([authClient.getSession(), refreshMe()]);
            }}
          />
          <AdminBasicInfoCard account={account} onSaved={refreshMe} />
        </div>
      ) : (
        <div className="flex max-w-xl flex-col gap-6">
          <ProfileTwoFactorCard
            twoFactorEnabled={Boolean(account.twoFactorEnabled)}
            onStatusChange={async () => {
              await Promise.all([authClient.getSession(), refreshMe()]);
              router.refresh();
            }}
          />
          <ProfileSecurityCard />
        </div>
      )}
    </div>
  );
}
