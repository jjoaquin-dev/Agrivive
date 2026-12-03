"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "../AdminAuthProvider";
import type { AccountStatus, AdminReportRow } from "../types";
import { type ModerationModalMode, UserModerationModal } from "./UserModerationModal";

export function UserModerationActionsCard({
  userId,
  userName,
  accountStatus,
  isActive,
  inReviewReports,
  onCompleted,
}: {
  userId: string;
  userName: string;
  accountStatus: AccountStatus;
  isActive: boolean;
  inReviewReports: AdminReportRow[];
  onCompleted: () => void;
}) {
  const { hasPermission } = useAdminAuth();
  const [mode, setMode] = useState<ModerationModalMode | null>(null);

  const canWarnPerm = hasPermission("users.warn");
  const canSuspendPerm = hasPermission("users.suspend");
  const canBlockPerm = hasPermission("users.block");

  const hasInReview = inReviewReports.length > 0;
  const isTrulyActive = accountStatus === "active" && isActive;
  const isActiveOrSuspended = isTrulyActive || accountStatus === "suspended";

  return (
    <section className="rounded-2xl border border-agrivive-border bg-white p-6">
      <h2 className="font-heading text-lg font-bold text-neutral-900">Moderation Actions</h2>
      {!hasInReview ? (
        <p className="mt-1.5 rounded-xl border border-[#F5D08A] bg-[#FEF3C7]/60 px-3.5 py-2 text-xs font-semibold text-[#92400E]">
          Warning, suspending, blocking, or deactivating requires at least one report for this user with status in_review.
        </p>
      ) : (
        <p className="mt-1 text-xs text-neutral-600">
          {inReviewReports.length} report(s) currently in_review for {userName}.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2.5">
        {canWarnPerm ? (
          <Button
            type="button"
            variant="outline"
            disabled={!isTrulyActive || !hasInReview}
            onClick={() => setMode("warn")}
            className="min-h-11 rounded-xl px-4 text-xs font-semibold"
          >
            Warn User
          </Button>
        ) : null}

        {canSuspendPerm && isTrulyActive ? (
          <Button
            type="button"
            variant="outline"
            disabled={!hasInReview}
            onClick={() => setMode("suspend")}
            className="min-h-11 rounded-xl border-[#F5D08A] px-4 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7]/50"
          >
            Suspend User
          </Button>
        ) : null}

        {canSuspendPerm && accountStatus === "suspended" ? (
          <Button
            type="button"
            onClick={() => setMode("lift_suspension")}
            className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            Lift Suspension
          </Button>
        ) : null}

        {canBlockPerm && isActiveOrSuspended ? (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={!hasInReview}
              onClick={() => setMode("block")}
              className="min-h-11 rounded-xl border-[#F5B5B5] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FDE8E8]/50"
            >
              Block Account
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!hasInReview}
              onClick={() => setMode("deactivate")}
              className="min-h-11 rounded-xl border-[#F5B5B5] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FDE8E8]/50"
            >
              Deactivate Account
            </Button>
          </>
        ) : null}

        {canBlockPerm && (accountStatus === "blocked" || accountStatus === "deactivated") ? (
          <Button
            type="button"
            onClick={() => setMode("lift_block")}
            className="min-h-11 rounded-xl bg-agrivive-primary px-4 text-xs font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            Lift {accountStatus === "blocked" ? "Block" : "Deactivation"}
          </Button>
        ) : null}
      </div>

      <UserModerationModal
        mode={mode}
        userId={userId}
        userName={userName}
        inReviewReports={inReviewReports}
        onClose={() => setMode(null)}
        onCompleted={onCompleted}
      />
    </section>
  );
}
