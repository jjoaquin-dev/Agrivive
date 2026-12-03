"use client";

import { useState } from "react";
import { Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmationModalComponent } from "@/src/components/ConfirmationModalComponent";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import { toggleFeatureFlag } from "@/src/features/admin/api/superAdmin";
import { AdminPageHeader } from "@/src/features/admin/components/AdminPageHeader";
import { AdminErrorState } from "@/src/features/admin/components/AdminStateViews";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { formatDateTime } from "@/src/lib/format";

export default function SuperAdminFeatureFlagsPage() {
  const { me, isSuperAdmin, refreshMe } = useAdminAuth();
  const [confirmFlag, setConfirmFlag] = useState<{ key: string; nextEnabled: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  if (!isSuperAdmin) {
    return <AdminErrorState message="Only the Super Admin can toggle system feature flags." />;
  }

  async function handleConfirmToggle() {
    if (!confirmFlag) return;
    setBusy(true);
    setNotice(null);
    try {
      await toggleFeatureFlag(confirmFlag.key, confirmFlag.nextEnabled);
      await refreshMe();
      setNotice({
        kind: "ok",
        text: confirmFlag.nextEnabled
          ? "Accreditation enabled. New Buyer and Seller registrations now require ID document review."
          : "Accreditation disabled. New Buyer and Seller registrations now use email OTP verification.",
      });
      setConfirmFlag(null);
    } catch (err) {
      setNotice({ kind: "err", text: (err as Error)?.message || "Could not update feature flag." });
      setConfirmFlag(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="System Feature Flags"
        description="Control runtime platform features. Changes take effect immediately and are recorded in the system audit log."
      />

      {notice ? (
        <p
          role={notice.kind === "err" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
            notice.kind === "ok"
              ? "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]"
              : "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]"
          }`}
        >
          {notice.text}
        </p>
      ) : null}

      <div className="space-y-4">
        {me?.features.map((flag) => (
          <section
            key={flag.key}
            className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-agrivive-border bg-white p-6 shadow-[0_2px_10px_rgba(20,35,26,0.03)]"
          >
            <div className="flex max-w-xl items-start gap-3.5">
              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-agrivive-mist text-agrivive-primary">
                <Sliders aria-hidden="true" className="size-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-heading text-lg font-bold capitalize text-neutral-900">{flag.key}</h2>
                  <AdminStatusBadge status={flag.enabled ? "active" : "deactivated"} />
                  <span className="text-xs font-medium text-neutral-600">
                    {flag.enabled ? "Document review active" : "Email OTP active"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-neutral-600">{flag.description}</p>
                <p className="mt-2 text-xs text-neutral-600">
                  {flag.updatedAt
                    ? `Last changed ${formatDateTime(flag.updatedAt)}`
                    : "Using default setting (disabled)"}
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => setConfirmFlag({ key: flag.key, nextEnabled: !flag.enabled })}
              className={`min-h-11 cursor-pointer rounded-xl px-5 text-xs font-semibold ${
                flag.enabled
                  ? "border border-[#F5B5B5] bg-white text-[#991B1B] hover:bg-[#FDE8E8]/50"
                  : "bg-agrivive-primary text-white hover:bg-agrivive-primaryPressed"
              }`}
            >
              {flag.enabled ? "Switch to Email OTP" : "Switch to Document Review"}
            </Button>
          </section>
        ))}
      </div>

      {confirmFlag ? (
        <ConfirmationModalComponent
          open={Boolean(confirmFlag)}
          onClose={() => setConfirmFlag(null)}
          onConfirm={handleConfirmToggle}
          loading={busy}
          variant={confirmFlag.nextEnabled ? "positive" : "neutral"}
          title={
            confirmFlag.nextEnabled
              ? "Enable Accreditation Document Review?"
              : "Disable Accreditation & Return to Email OTP?"
          }
          description={
            confirmFlag.nextEnabled
              ? "New Buyer and Seller sign-ups will enter pending_accreditation and must upload an ID document for review before using Marketplace transactions."
              : "New Buyer and Seller sign-ups will verify via email OTP code. Admins will not be able to open accreditation endpoints while disabled."
          }
          confirmLabel={confirmFlag.nextEnabled ? "Enable Document Review" : "Use Email OTP"}
          cancelLabel="Cancel"
        />
      ) : null}
    </div>
  );
}
