"use client";

import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AdminLoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-2xl border border-agrivive-border bg-white px-6 py-14 text-center shadow-[0_2px_10px_rgba(20,35,26,0.03)]"
    >
      <Loader2 aria-hidden="true" className="size-6 animate-spin text-agrivive-primary" />
      <p className="mt-3 text-sm font-medium text-neutral-700">{label}</p>
    </div>
  );
}

export function AdminErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#F5B5B5] bg-[#FDE8E8]/60 p-6 text-center shadow-[0_2px_10px_rgba(20,35,26,0.03)]"
    >
      <AlertTriangle aria-hidden="true" className="mx-auto size-7 text-[#991B1B]" />
      <p className="mt-2.5 text-sm font-semibold text-[#991B1B]">{message}</p>
      {onRetry ? (
        <Button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 cursor-pointer rounded-xl bg-agrivive-primary px-5 text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
        >
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function AdminEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-agrivive-border bg-white px-6 py-12 text-center shadow-[0_2px_10px_rgba(20,35,26,0.03)]">
      <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-agrivive-mist text-agrivive-primary">
        <Inbox aria-hidden="true" className="size-5" />
      </div>
      <h2 className="mt-3 font-heading text-base font-bold text-neutral-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-neutral-600">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
