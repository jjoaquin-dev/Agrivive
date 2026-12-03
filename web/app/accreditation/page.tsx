"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { ApiError } from "@/src/lib/api";
import { authClient } from "@/src/lib/auth-client";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";
import {
  getMyAccreditation,
  getMyDocumentDownload,
  type MyAccreditationResponse,
} from "@/src/features/accreditation/api";
import { AccreditationUploadForm } from "@/src/features/accreditation/components/AccreditationUploadForm";
import { AccreditationOtpForm } from "@/src/features/accreditation/components/AccreditationOtpForm";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";

export default function AccreditationPage() {
  const router = useRouter();
  const [data, setData] = useState<MyAccreditationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getMyAccreditation(signal);
        setData(res);
        setShowForm(!res.latestApplication || res.latestApplication.status === "rejected");
      } catch (err) {
        if (signal?.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login?next=/accreditation");
          return;
        }
        if (!quiet) setError((err as Error)?.message || "Could not load your application.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: Boolean(data),
    needsUser: true,
    match: (event) =>
      event.type === "accreditation.changed" ||
      event.type === "user.changed" ||
      event.type === "feature.changed",
  });

  async function openOwnDoc(documentId: string) {
    setOpeningId(documentId);
    try {
      const res = await getMyDocumentDownload(documentId);
      window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError((err as Error)?.message || "Could not open document.");
    } finally {
      setOpeningId(null);
    }
  }

  async function signOut() {
    await authClient.signOut();
    router.replace("/login");
  }

  const app = data?.latestApplication;
  const targetRole = data?.account.roles.includes("seller") ? "seller" : "buyer";
  const approved = data?.account.accountStatus === "active";

  return (
    <main className="min-h-screen bg-agrivive-background px-4 py-10">
      <div className="mx-auto max-w-xl space-y-5">
        <div>
          <h1 className="font-heading text-2xl font-bold text-neutral-900">Account Review</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Send a clear photo or PDF of your government ID. A reviewer checks it before you can reserve or sell.
          </p>
        </div>

        {loading ? (
          <AdminLoadingState label="Loading your application..." />
        ) : error || !data ? (
          <AdminErrorState message={error || "Could not load your application."} onRetry={() => void load()} />
        ) : (
          <>
            {app ? (
              <section className="rounded-2xl border border-agrivive-border bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-heading text-base font-bold text-neutral-900">Latest Application</h2>
                  <AdminStatusBadge status={app.status} />
                </div>
                <p className="mt-1 text-xs text-neutral-600">Sent {formatDateTime(app.createdAt)}</p>
                {app.status === "pending" ? (
                  <p className="mt-3 text-sm text-neutral-800">
                    A reviewer is checking your documents. We will email you when it is done.
                  </p>
                ) : null}
                {app.status === "rejected" && app.reviewNote ? (
                  <p className="mt-3 rounded-xl bg-[#FDE8E8]/60 p-3 text-sm text-[#991B1B]">
                    Reviewer note: {app.reviewNote}
                  </p>
                ) : null}
                <ul className="mt-3 space-y-2">
                  {app.documents.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-agrivive-background px-3 py-2 text-xs text-neutral-800"
                    >
                      <span className="truncate capitalize">
                        {d.label.replace(/_/g, " ")}: {d.fileName}
                      </span>
                      <button
                        type="button"
                        disabled={openingId === d.documentId}
                        onClick={() => void openOwnDoc(d.documentId)}
                        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-agrivive-border bg-white px-2.5 font-semibold text-agrivive-primary"
                      >
                        <ExternalLink aria-hidden="true" className="size-3" />
                        <span>{openingId === d.documentId ? "Opening..." : "View"}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {approved ? (
              <Link
                href="/marketplace"
                className="flex min-h-12 items-center justify-center rounded-xl bg-agrivive-primary text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
              >
                Go to Marketplace
              </Link>
            ) : !data.featureEnabled ? (
              <AccreditationOtpForm
                email={data.account.email}
                onActivated={() => router.replace("/marketplace")}
              />
            ) : showForm ? (
              <section className="rounded-2xl border border-agrivive-border bg-white p-5">
                <h2 className="mb-4 font-heading text-base font-bold text-neutral-900">
                  {app?.status === "rejected" ? "Send Updated Documents" : "Send Your Documents"}
                </h2>
                <AccreditationUploadForm
                  targetRole={targetRole}
                  existingDocuments={data.availableDocuments}
                  onSubmitted={() => void load()}
                />
              </section>
            ) : null}

            <button
              type="button"
              onClick={() => void signOut()}
              className="min-h-11 w-full rounded-xl border border-agrivive-border bg-white text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Sign out
            </button>
          </>
        )}
      </div>
    </main>
  );
}
