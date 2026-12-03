"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  clearPermissions,
  grantPermissions,
  replacePermissions,
} from "../api/superAdmin";
import { ALL_ADMIN_PERMISSIONS, type AdminPermission } from "../types";

export function AdminPermissionsCard({
  adminId,
  currentPermissions,
  onUpdated,
}: {
  adminId: string;
  currentPermissions: AdminPermission[];
  onUpdated: (next: AdminPermission[]) => void;
}) {
  const [selected, setSelected] = useState<AdminPermission[]>(currentPermissions);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setSelected(currentPermissions);
  }, [currentPermissions]);

  function togglePerm(perm: AdminPermission) {
    setSelected((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
    setFeedback(null);
  }

  const newlySelected = selected.filter((p) => !currentPermissions.includes(p));

  async function handleReplace() {
    setBusyAction("replace");
    setFeedback(null);
    try {
      const res = await replacePermissions(adminId, selected);
      onUpdated(res.permissions);
      setFeedback({ kind: "ok", text: "Permissions replaced." });
    } catch (err) {
      setFeedback({ kind: "err", text: (err as Error)?.message || "Could not replace permissions." });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleGrantNew() {
    if (newlySelected.length === 0) return;
    setBusyAction("grant");
    setFeedback(null);
    try {
      const res = await grantPermissions(adminId, newlySelected);
      onUpdated(res.permissions);
      setFeedback({ kind: "ok", text: "Selected permissions granted." });
    } catch (err) {
      setFeedback({ kind: "err", text: (err as Error)?.message || "Could not grant permissions." });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleClear() {
    setBusyAction("clear");
    setFeedback(null);
    try {
      const res = await clearPermissions(adminId);
      onUpdated(res.permissions);
      setFeedback({ kind: "ok", text: "All permissions cleared." });
    } catch (err) {
      setFeedback({ kind: "err", text: (err as Error)?.message || "Could not clear permissions." });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="rounded-2xl border border-agrivive-border bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-neutral-900">Admin Permissions</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Admins can only run actions matching their granted permissions.
      </p>

      {feedback ? (
        <p
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            feedback.kind === "ok"
              ? "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]"
              : "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]"
          }`}
        >
          {feedback.text}
        </p>
      ) : null}

      <div className="mt-4 space-y-2.5">
        {ALL_ADMIN_PERMISSIONS.map((perm) => {
          const checked = selected.includes(perm.key);
          const inputId = `perm-${perm.key}`;
          return (
            <label
              key={perm.key}
              htmlFor={inputId}
              className="flex items-start gap-3 rounded-xl border border-agrivive-border bg-agrivive-background p-3.5"
            >
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={() => togglePerm(perm.key)}
                disabled={Boolean(busyAction)}
                className="mt-0.5 size-4 accent-agrivive-primary"
              />
              <div>
                <span className="block text-sm font-semibold text-neutral-900">
                  {perm.label} <span className="font-normal text-neutral-600">({perm.key})</span>
                </span>
                <span className="mt-0.5 block text-xs text-neutral-600">{perm.description}</span>
              </div>
            </label>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-agrivive-border pt-4">
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => void handleReplace()}
            className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            {busyAction === "replace" ? "Saving..." : "Replace Permissions"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(busyAction) || newlySelected.length === 0}
            onClick={() => void handleGrantNew()}
            className="min-h-11 rounded-xl px-4 text-xs font-semibold"
          >
            {busyAction === "grant" ? "Granting..." : `Grant Added (${newlySelected.length})`}
          </Button>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={Boolean(busyAction) || currentPermissions.length === 0}
          onClick={() => void handleClear()}
          className="min-h-11 rounded-xl border-[#F5B5B5] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FDE8E8]/50"
        >
          {busyAction === "clear" ? "Clearing..." : "Clear All Permissions"}
        </Button>
      </div>
    </section>
  );
}
