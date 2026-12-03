"use client";

export function AdminStatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  const styles: Record<string, { label: string; className: string }> = {
    active: {
      label: "Active",
      className: "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]",
    },
    approved: {
      label: "Approved",
      className: "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]",
    },
    confirmed: {
      label: "Confirmed",
      className: "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]",
    },
    resolved: {
      label: "Resolved",
      className: "border-[#B6DCA2] bg-[#EAF7E2] text-[#2F6819]",
    },
    pending: {
      label: "Pending review",
      className: "border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]",
    },
    pending_accreditation: {
      label: "Pending accreditation",
      className: "border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]",
    },
    submitted: {
      label: "Submitted",
      className: "border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]",
    },
    pending_corroboration: {
      label: "Awaiting corroboration",
      className: "border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]",
    },
    in_review: {
      label: "In review",
      className: "border-[#93C5FD] bg-[#EFF6FF] text-[#1E40AF]",
    },
    suspended: {
      label: "Suspended",
      className: "border-[#F5D08A] bg-[#FEF3C7] text-[#92400E]",
    },
    blocked: {
      label: "Blocked",
      className: "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]",
    },
    deactivated: {
      label: "Deactivated",
      className: "border-[#D4D4D8] bg-[#F4F4F5] text-[#3F3F46]",
    },
    rejected: {
      label: "Rejected",
      className: "border-[#F5B5B5] bg-[#FDE8E8] text-[#991B1B]",
    },
    dismissed: {
      label: "Dismissed",
      className: "border-[#D4D4D8] bg-[#F4F4F5] text-[#3F3F46]",
    },
  };

  const entry = styles[normalized] ?? {
    label: status.replace(/_/g, " "),
    className: "border-[#D4D4D8] bg-[#F4F4F5] text-[#3F3F46]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${entry.className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {entry.label}
    </span>
  );
}
