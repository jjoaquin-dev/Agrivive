"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { updateReportStatus } from "../api/reports";
import type { AdminReportRow } from "../types";

type EditableStatus =
  | "submitted"
  | "pending_corroboration"
  | "in_review"
  | "resolved"
  | "dismissed"
  | "confirmed"
  | "rejected";

export function ReportStatusForm({
  report,
  onSaved,
}: {
  report: AdminReportRow;
  onSaved: () => Promise<void>;
}) {
  const [nextStatus, setNextStatus] = useState<EditableStatus>(
    (report.status as EditableStatus) || "in_review",
  );
  const [adminNotes, setAdminNotes] = useState(report.adminNotes ?? "");
  const [resolution, setResolution] = useState(report.resolution ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function handleSaveStatus(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await updateReportStatus(report.id, {
        status: nextStatus,
        adminNotes,
        resolution,
      });
      setFeedback({
        kind: "ok",
        text:
          nextStatus === "in_review"
            ? "Report moved to in_review. Authorized moderators can now warn, suspend, block, or deactivate the reported user."
            : `Report status updated to ${nextStatus}.`,
      });
      await onSaved();
    } catch (err) {
      setFeedback({ kind: "err", text: (err as Error)?.message || "Could not update report status." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSaveStatus} className="space-y-4 rounded-2xl border border-agrivive-border bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-neutral-900">Update Report Status</h2>
      <p className="text-xs text-neutral-600">
        Set status to <span className="font-semibold">in_review</span> before issuing a warning, suspension, block, or deactivation against {report.subjectName}.
      </p>

      {feedback ? (
        <p
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
            feedback.kind === "ok"
              ? "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]"
              : "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]"
          }`}
        >
          {feedback.text}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rep-status-select" className="block text-xs font-semibold text-neutral-800">
            Status
          </label>
          <select
            id="rep-status-select"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as EditableStatus)}
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border bg-white px-3 text-sm text-neutral-900"
          >
            <option value="submitted">Submitted</option>
            <option value="pending_corroboration">Awaiting corroboration</option>
            <option value="in_review">In review (unlocks moderation)</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
            <option value="confirmed">Confirmed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <div>
          <label htmlFor="rep-resolution" className="block text-xs font-semibold text-neutral-800">
            Resolution summary (optional)
          </label>
          <input
            id="rep-resolution"
            type="text"
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            placeholder="Summary of outcome"
            className="mt-1.5 h-11 w-full rounded-xl border border-agrivive-border px-3.5 text-sm text-neutral-900"
          />
        </div>
      </div>

      <div>
        <label htmlFor="rep-notes" className="block text-xs font-semibold text-neutral-800">
          Internal moderator notes
        </label>
        <textarea
          id="rep-notes"
          rows={3}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Record investigation notes for other moderators"
          className="mt-1.5 w-full rounded-xl border border-agrivive-border p-3 text-sm text-neutral-900"
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
        >
          {saving ? "Saving..." : "Save Report Status"}
        </Button>
      </div>
    </form>
  );
}
