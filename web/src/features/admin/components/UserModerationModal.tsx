"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminDialog } from "./AdminDialog";
import {
  blockUser,
  deactivateUser,
  liftUserBlock,
  liftUserSuspension,
  suspendUser,
  warnUser,
} from "../api/users";
import type { AdminReportRow } from "../types";

export type ModerationModalMode =
  | "warn"
  | "suspend"
  | "lift_suspension"
  | "block"
  | "deactivate"
  | "lift_block";

export function UserModerationModal({
  mode,
  userId,
  userName,
  inReviewReports,
  onClose,
  onCompleted,
}: {
  mode: ModerationModalMode | null;
  userId: string;
  userName: string;
  inReviewReports: AdminReportRow[];
  onClose: () => void;
  onCompleted: () => void;
}) {
  const [reportId, setReportId] = useState<string>(inReviewReports[0]?.id ?? "");
  const [durationHours, setDurationHours] = useState(24);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!mode) return null;

  const needsReport = mode === "warn" || mode === "suspend" || mode === "block" || mode === "deactivate";
  const selectedReportId = reportId || inReviewReports[0]?.id;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!mode) return;
    const minLen = mode.startsWith("lift_") ? 5 : 10;
    if (reason.trim().length < minLen) {
      setError(`Enter a reason of at least ${minLen} characters.`);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (mode === "warn") await warnUser(userId, { reason: reason.trim(), reportId: selectedReportId });
      else if (mode === "suspend") {
        await suspendUser(userId, { durationHours, reason: reason.trim(), reportId: selectedReportId });
      } else if (mode === "lift_suspension") await liftUserSuspension(userId, reason.trim());
      else if (mode === "block") await blockUser(userId, { reason: reason.trim(), reportId: selectedReportId });
      else if (mode === "deactivate") await deactivateUser(userId, { reason: reason.trim(), reportId: selectedReportId });
      else if (mode === "lift_block") await liftUserBlock(userId, reason.trim());

      setReason("");
      onClose();
      onCompleted();
    } catch (err) {
      setError((err as Error)?.message || "Moderation action failed.");
    } finally {
      setBusy(false);
    }
  }

  const title = `${mode.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}: ${userName}`;

  return (
    <AdminDialog open={Boolean(mode)} onClose={onClose} busy={busy} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <p role="alert" className="rounded-xl border border-[#F5B5B5] bg-[#FDE8E8]/60 px-3.5 py-2 text-xs font-semibold text-[#991B1B]">
            {error}
          </p>
        ) : null}

        {needsReport ? (
          <div>
            <label htmlFor="mod-report-select" className="block text-xs font-semibold text-neutral-800">
              Linked in_review report
            </label>
            <select
              id="mod-report-select"
              value={selectedReportId ?? ""}
              onChange={(e) => setReportId(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
            >
              {inReviewReports.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  {rep.reason.replace(/_/g, " ")} (Order {rep.orderId.slice(0, 8)})
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {mode === "suspend" ? (
          <div>
            <label htmlFor="mod-duration" className="block text-xs font-semibold text-neutral-800">
              Suspension duration (hours, 1 to 2160)
            </label>
            <input
              id="mod-duration"
              type="number"
              min={1}
              max={2160}
              required
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="mod-reason" className="block text-xs font-semibold text-neutral-800">
            Moderation reason
          </label>
          <textarea
            id="mod-reason"
            rows={3}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain the reason recorded in moderation history and sent to the user"
            className="mt-1.5 w-full rounded-xl border border-agrivive-border p-3 text-sm text-neutral-900"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose} className="min-h-11 rounded-xl px-4 text-xs font-semibold">
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={busy}
            className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            {busy ? "Applying..." : "Confirm Action"}
          </Button>
        </div>
      </form>
    </AdminDialog>
  );
}
