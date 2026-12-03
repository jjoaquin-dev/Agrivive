"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function AdminPageHeader({
  title,
  description,
  backHref,
  backLabel,
  badge,
  actions,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      {backHref && backLabel ? (
        <Link
          href={backHref}
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-agrivive-primary hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>{backLabel}</span>
        </Link>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-agrivive-border bg-white p-5 shadow-[0_2px_12px_rgba(20,35,26,0.04)] sm:p-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold text-neutral-900">{title}</h1>
            {badge}
          </div>
          {description ? <p className="mt-1.5 max-w-3xl text-sm text-neutral-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>
    </div>
  );
}
