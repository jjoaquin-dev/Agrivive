"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  type ApplicantDocumentRow,
  submitMyAccreditation,
  uploadApplicantDocument,
} from "../api";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

export function AccreditationUploadForm({
  targetRole,
  existingDocuments,
  onSubmitted,
}: {
  targetRole: "buyer" | "seller";
  existingDocuments: ApplicantDocumentRow[];
  onSubmitted: () => void;
}) {
  const [idFile, setIdFile] = useState<File | null>(null);
  const [permitFile, setPermitFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const reusableId = existingDocuments.find((d) => d.purpose === "accreditation_id");
    if (!idFile && !reusableId) {
      setError("Upload a photo or PDF of a government ID.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const idDoc = idFile ? await uploadApplicantDocument(idFile, "accreditation_id") : reusableId!;
      const docs: { documentId: string; label: "government_id" | "business_permit" }[] = [
        { documentId: idDoc.id, label: "government_id" },
      ];
      if (permitFile) {
        const permit = await uploadApplicantDocument(permitFile, "accreditation_business_permit");
        docs.push({ documentId: permit.id, label: "business_permit" });
      }
      await submitMyAccreditation({ targetRole, notes: notes.trim() || undefined, documents: docs });
      onSubmitted();
    } catch (err) {
      setError((err as Error)?.message || "Could not send your application.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <p role="alert" className="rounded-xl border border-[#F5B5B5] bg-[#FDE8E8]/60 px-3.5 py-2.5 text-xs font-semibold text-[#991B1B]">
          {error}
        </p>
      ) : null}

      <div>
        <label htmlFor="acc-id-file" className="block text-sm font-semibold text-neutral-900">
          Government ID (required)
        </label>
        <p className="text-xs text-neutral-600">JPG, PNG, WebP, or PDF under 5 MB.</p>
        <input
          id="acc-id-file"
          type="file"
          accept={ACCEPT}
          onChange={(e) => setIdFile(e.target.files?.[0] ?? null)}
          className="mt-1.5 block w-full rounded-xl border border-agrivive-border bg-white p-2.5 text-sm"
        />
      </div>

      {targetRole === "seller" ? (
        <div>
          <label htmlFor="acc-permit-file" className="block text-sm font-semibold text-neutral-900">
            Business or stall permit (optional)
          </label>
          <input
            id="acc-permit-file"
            type="file"
            accept={ACCEPT}
            onChange={(e) => setPermitFile(e.target.files?.[0] ?? null)}
            className="mt-1.5 block w-full rounded-xl border border-agrivive-border bg-white p-2.5 text-sm"
          />
        </div>
      ) : null}

      <div>
        <label htmlFor="acc-notes" className="block text-sm font-semibold text-neutral-900">
          Note for the reviewer (optional)
        </label>
        <textarea
          id="acc-notes"
          rows={3}
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Anything the reviewer should know"
          className="mt-1.5 w-full rounded-xl border border-agrivive-border p-3 text-sm"
        />
      </div>

      <Button
        type="submit"
        disabled={busy}
        className="min-h-12 w-full rounded-xl bg-agrivive-primary text-sm font-semibold text-white hover:bg-agrivive-primaryPressed"
      >
        {busy ? "Sending..." : "Send for Review"}
      </Button>
    </form>
  );
}
