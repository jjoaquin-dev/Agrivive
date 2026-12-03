"use client";

import Link from "next/link";
import { Lock } from "lucide-react";

export function AdminAccessDeniedView({
  message,
  onSignOutClick,
}: {
  message: string;
  onSignOutClick: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-agrivive-background p-6">
      <div className="w-full max-w-md rounded-2xl border border-agrivive-border bg-white p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E]">
          <Lock aria-hidden="true" className="size-6" />
        </div>
        <h1 className="mt-4 font-heading text-xl font-bold text-neutral-900">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-neutral-600">{message}</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/marketplace"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-agrivive-primary px-4 text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
          >
            Return to Marketplace
          </Link>
          <button
            type="button"
            onClick={onSignOutClick}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-agrivive-border px-4 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}
