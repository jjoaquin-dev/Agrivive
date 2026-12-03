"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/src/lib/format";
import { approveAccreditation, rejectAccreditation } from "../api/accreditation";
import type { AccreditationApplicationRow } from "../types";

export function AccreditationDecisionCard({
  application,
  onDecided,
}: {
  application: AccreditationApplicationRow;
  onDecided: () => Promise<void>;
}) {
  const [reviewNote, setReviewNote] = useState(application.reviewNote ?? "");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function handleApprove() {
    setBusy("approve");
    setFeedback(null);
    try {
      await approveAccreditation(application.id, reviewNote.trim() || undefined);
      setFeedback({ kind: "ok", text: "Application approved and applicant account activated." });
      await onDecided();
    } catch (err) {
      setFeedback({ kind: "err", text: (err as Error)?.message || "Could not approve application." });
    } finally {
      setBusy(null);
    }
  }

  async function handleReject() {
    if (reviewNote.trim().length < 10) {
      setFeedback({ kind: "err", text: "Enter a rejection reason of at least 10 characters." });
      return;
    }
    setBusy("reject");
    setFeedback(null);
    try {
      await rejectAccreditation(application.id, reviewNote.trim());
      setFeedback({
        kind: "ok",
        text: "Application rejected. Applicant can upload updated documents and resubmit.",
      });
      await onDecided();
    } catch (err) {
      setFeedback({ kind: "err", text: (err as Error)?.message || "Could not reject application." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="rounded-2xl border border-agrivive-border bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-neutral-900">Review Decision</h2>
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

      <div className="mt-4">
        <label htmlFor="acc-review-note" className="block text-xs font-semibold text-neutral-800">
          Reviewer note (required when rejecting, minimum 10 characters)
        </label>
        <textarea
          id="acc-review-note"
          rows={3}
          disabled={application.status !== "pending" || Boolean(busy)}
          value={reviewNote}
          onChange={(e) => setReviewNote(e.target.value)}
          placeholder="Write review notes or explain what the applicant needs to re-upload"
          className="mt-1.5 w-full rounded-xl border border-agrivive-border p-3 text-sm text-neutral-900 disabled:bg-neutral-100"
        />
      </div>

      {application.status === "pending" ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void handleApprove()}
            className="min-h-11 rounded-xl bg-agrivive-primary px-5 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            {busy === "approve" ? "Approving..." : "Approve Accreditation"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(busy)}
            onClick={() => void handleReject()}
            className="min-h-11 rounded-xl border-[#F5B5B5] px-5 text-xs font-semibold text-[#991B1B] hover:bg-[#FDE8E8]/50"
          >
            {busy === "reject" ? "Rejecting..." : "Reject Application"}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-xs text-neutral-600">
          Decided {application.reviewedAt ? formatDateTime(application.reviewedAt) : "previously"}
          {application.reviewerName ? ` by ${application.reviewerName}` : ""}.
        </p>
      )}
    </section>
  );
}
