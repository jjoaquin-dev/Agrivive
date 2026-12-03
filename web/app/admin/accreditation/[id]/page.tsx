"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdminAuth } from "@/src/features/admin/AdminAuthProvider";
import {
  getAccreditationDetail,
  getAccreditationDocumentUrl,
} from "@/src/features/admin/api/accreditation";
import type { AccreditationApplicationRow } from "@/src/features/admin/types";
import { AdminStatusBadge } from "@/src/features/admin/components/AdminStatusBadge";
import { AdminErrorState, AdminLoadingState } from "@/src/features/admin/components/AdminStateViews";
import { AccreditationDecisionCard } from "@/src/features/admin/components/AccreditationDecisionCard";
import { formatDateTime } from "@/src/lib/format";
import { useLiveEvent } from "@/src/lib/useLiveEvent";

export default function AdminAccreditationDetailPage() {
  const params = useParams<{ id: string }>();
  const appId = params?.id ?? "";
  const { hasPermission } = useAdminAuth();

  const [application, setApplication] = useState<AccreditationApplicationRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  const canReview = hasPermission("accreditation.review");

  const load = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      if (!canReview || !appId) return;
      if (!quiet) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getAccreditationDetail(appId, signal);
        setApplication(res.application);
      } catch (err) {
        if (!signal?.aborted && !quiet) setError((err as Error)?.message || "Could not load application.");
      } finally {
        if (!signal?.aborted && !quiet) setLoading(false);
      }
    },
    [canReview, appId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useLiveEvent(() => void load(undefined, true), {
    enabled: canReview && Boolean(appId),
    needsUser: true,
    match: (event) =>
      (event.type === "accreditation.changed" && event.applicationId === appId) ||
      event.type === "user.changed",
  });

  async function handleOpenDoc(docId: string) {
    setOpeningDocId(docId);
    setDocError(null);
    try {
      const res = await getAccreditationDocumentUrl(appId, docId);
      window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setDocError((err as Error)?.message || "Could not open document.");
    } finally {
      setOpeningDocId(null);
    }
  }

  if (!canReview) {
    return <AdminErrorState message="Missing permission: accreditation.review." />;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/accreditation"
        className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-agrivive-primary hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        <span>Back to Accreditation Queue</span>
      </Link>

      {loading ? (
        <AdminLoadingState label="Loading accreditation application..." />
      ) : error || !application ? (
        <AdminErrorState message={error || "Application not found."} onRetry={() => void load()} />
      ) : (
        <>
          <section className="rounded-2xl border border-agrivive-border bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold text-neutral-900">
                  {application.applicantName}
                </h1>
                <p className="mt-1 text-sm text-neutral-600">
                  {application.applicantEmail} · Role requested:{" "}
                  <span className="font-semibold capitalize">{application.targetRole}</span> · Submitted{" "}
                  {formatDateTime(application.createdAt)}
                </p>
              </div>
              <AdminStatusBadge status={application.status} />
            </div>

            {application.notes ? (
              <div className="mt-4 rounded-xl bg-agrivive-background p-3.5 text-sm text-neutral-800">
                <p className="text-xs font-semibold text-neutral-600">Applicant note</p>
                <p className="mt-1">{application.notes}</p>
              </div>
            ) : null}

            <div className="mt-6 border-t border-agrivive-border pt-5">
              <h2 className="font-heading text-base font-bold text-neutral-900">
                Submitted Identity Documents
              </h2>
              <p className="mt-0.5 text-xs text-neutral-600">
                Opened via the accreditation application document endpoint (5-minute signed link).
              </p>

              {docError ? (
                <p role="alert" className="mt-2 rounded-xl border border-[#F5B5B5] bg-[#FDE8E8]/60 px-3 py-2 text-xs font-semibold text-[#991B1B]">
                  {docError}
                </p>
              ) : null}

              <div className="mt-3 space-y-2.5">
                {(application.documents ?? []).map((doc) => (
                  <div
                    key={doc.documentId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-agrivive-border bg-agrivive-background p-3.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">{doc.fileName}</p>
                      <p className="text-xs text-neutral-600 capitalize">
                        {doc.label.replace(/_/g, " ")} · {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.contentType}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={openingDocId === doc.documentId}
                      onClick={() => void handleOpenDoc(doc.documentId)}
                      className="min-h-11 rounded-xl bg-white px-4 text-xs font-semibold"
                    >
                      <ExternalLink aria-hidden="true" className="mr-1.5 size-3.5" />
                      {openingDocId === doc.documentId ? "Opening..." : "Inspect Document"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <AccreditationDecisionCard application={application} onDecided={() => load()} />
        </>
      )}
    </div>
  );
}
