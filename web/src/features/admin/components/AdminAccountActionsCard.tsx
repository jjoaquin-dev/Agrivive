"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmationModalComponent } from "@/src/components/ConfirmationModalComponent";
import {
  deactivateAdmin,
  demoteAdmin,
  reactivateAdmin,
  sendAdminResetEmail,
  suspendAdmin,
} from "../api/superAdmin";
import type { AdminAccountSummary } from "../types";

type PendingAction = "suspend" | "deactivate" | "reactivate" | "demote" | null;

export function AdminAccountActionsCard({
  admin,
  onChanged,
}: {
  admin: AdminAccountSummary;
  onChanged: () => void;
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function handleSendReset() {
    setResetBusy(true);
    setNotice(null);
    try {
      const res = await sendAdminResetEmail(admin.id);
      setNotice({ kind: "ok", text: `Password reset link sent to ${res.email}.` });
    } catch (err) {
      setNotice({ kind: "err", text: (err as Error)?.message || "Could not send password reset email." });
    } finally {
      setResetBusy(false);
    }
  }

  async function runConfirmedAction() {
    if (!pendingAction) return;
    setBusy(true);
    setNotice(null);
    try {
      if (pendingAction === "suspend") {
        await suspendAdmin(admin.id, "Access revoked by Super Admin");
        setNotice({ kind: "ok", text: "Admin access suspended and active sessions revoked." });
      } else if (pendingAction === "deactivate") {
        await deactivateAdmin(admin.id, "Deactivated by Super Admin");
        setNotice({ kind: "ok", text: "Admin account deactivated." });
      } else if (pendingAction === "reactivate") {
        await reactivateAdmin(admin.id, "Reactivated by Super Admin");
        setNotice({ kind: "ok", text: "Admin account reactivated." });
      } else if (pendingAction === "demote") {
        await demoteAdmin(admin.id, "Demoted to Buyer by Super Admin");
        router.push("/admin/admins");
        return;
      }
      setPendingAction(null);
      onChanged();
    } catch (err) {
      setNotice({ kind: "err", text: (err as Error)?.message || "Action failed." });
      setPendingAction(null);
    } finally {
      setBusy(false);
    }
  }

  const modalCopy: Record<Exclude<PendingAction, null>, { title: string; desc: string; label: string; variant: "positive" | "destructive" }> = {
    suspend: {
      title: "Suspend Admin Access",
      desc: `Revoke administrator access for ${admin.name}? Active sessions end immediately until reactivated.`,
      label: "Suspend Access",
      variant: "destructive",
    },
    deactivate: {
      title: "Deactivate Admin Account",
      desc: `Deactivate ${admin.name}'s Admin account? Admin accounts are never permanently deleted and can be reactivated later.`,
      label: "Deactivate Admin",
      variant: "destructive",
    },
    reactivate: {
      title: "Reactivate Admin Account",
      desc: `Restore active administrator sign-in access for ${admin.name}?`,
      label: "Reactivate Admin",
      variant: "positive",
    },
    demote: {
      title: "Demote Admin to Buyer",
      desc: `Demote ${admin.name} back to a Buyer account? All granted Admin permissions are cleared immediately.`,
      label: "Demote to Buyer",
      variant: "destructive",
    },
  };

  const activeModal = pendingAction ? modalCopy[pendingAction] : null;

  return (
    <section className="rounded-2xl border border-agrivive-border bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-neutral-900">Access &amp; Role Controls</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Send a password reset link, revoke or restore sign-in access, or demote this Admin back to a Buyer.
      </p>

      {notice ? (
        <p
          role={notice.kind === "err" ? "alert" : "status"}
          className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            notice.kind === "ok"
              ? "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]"
              : "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]"
          }`}
        >
          {notice.text}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={resetBusy || admin.accountStatus !== "active"}
            onClick={() => void handleSendReset()}
            className="min-h-11 rounded-xl px-4 text-xs font-semibold"
          >
            {resetBusy ? "Sending..." : "Send Password Reset Email"}
          </Button>

          {admin.accountStatus !== "active" ? (
            <Button
              type="button"
              onClick={() => setPendingAction("reactivate")}
              className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
            >
              Reactivate Admin
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {admin.accountStatus === "active" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingAction("suspend")}
              className="min-h-11 rounded-xl border-[#F5D08A] px-4 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7]/50"
            >
              Suspend (Revoke Access)
            </Button>
          ) : null}

          {admin.accountStatus !== "deactivated" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingAction("deactivate")}
              className="min-h-11 rounded-xl border-[#F5B5B5] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FDE8E8]/50"
            >
              Deactivate Admin
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            onClick={() => setPendingAction("demote")}
            className="min-h-11 rounded-xl border-[#F5B5B5] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FDE8E8]/50"
          >
            Demote to Buyer
          </Button>
        </div>
      </div>

      {activeModal ? (
        <ConfirmationModalComponent
          open={Boolean(pendingAction)}
          onClose={() => setPendingAction(null)}
          onConfirm={runConfirmedAction}
          loading={busy}
          variant={activeModal.variant}
          title={activeModal.title}
          description={activeModal.desc}
          confirmLabel={activeModal.label}
          cancelLabel="Cancel"
        />
      ) : null}
    </section>
  );
}
