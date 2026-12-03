import { File } from "expo-file-system";
import { apiFetch, UPLOAD_TIMEOUT_MS } from "../../api/client";
import { shrinkImage } from "../../utils/shrinkImage";

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

function normalizeDocMime(rawMime: string | undefined, nameOrUri: string): string {
  const cleaned = (rawMime || "").split(";")[0]?.trim().toLowerCase() ?? "";
  if (cleaned === "image/jpg" || cleaned === "image/pjpeg") return "image/jpeg";
  if (cleaned === "image/x-png") return "image/png";
  if (cleaned === "application/x-pdf") return "application/pdf";
  if (cleaned && cleaned !== "application/octet-stream") return cleaned;
  const ext = nameOrUri.split("?")[0]?.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] || "image/jpeg";
}

export interface MobileApplicantDocument {
  id: string;
  purpose: "accreditation_id" | "accreditation_business_permit";
  fileName: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface MobileMyAccreditation {
  featureEnabled: boolean;
  account: {
    id: string;
    name: string;
    email: string;
    roles: string[];
    accountStatus: string;
    isActive: boolean;
  };
  latestApplication: {
    id: string;
    targetRole: "buyer" | "seller";
    status: "pending" | "approved" | "rejected";
    notes: string | null;
    reviewNote: string | null;
    reviewedAt: string | null;
    createdAt: string;
    documents: {
      id: string;
      documentId: string;
      label: string;
      fileName: string;
    }[];
  } | null;
  availableDocuments: MobileApplicantDocument[];
}

export async function fetchMobileAuthFeatures(): Promise<{ accreditation: boolean }> {
  try {
    return await apiFetch<{ accreditation: boolean }>("/auth/features");
  } catch {
    return { accreditation: false };
  }
}

export function fetchMyAccreditation() {
  return apiFetch<MobileMyAccreditation>("/accreditation/me");
}

export async function uploadMobileDocument(params: {
  uri: string;
  name: string;
  mimeType: string;
  sizeBytes?: number;
  purpose: "accreditation_id" | "accreditation_business_permit";
}) {
  const normalizedMime = normalizeDocMime(params.mimeType, params.name || params.uri);
  const isPdf = normalizedMime === "application/pdf";
  if (isPdf && typeof params.sizeBytes === "number" && params.sizeBytes > MAX_DOCUMENT_BYTES) {
    throw new Error("PDF files must be 5 MB or smaller.");
  }

  const isImage = !isPdf && normalizedMime.startsWith("image/");
  const finalUri = isImage ? await shrinkImage(params.uri) : params.uri;
  const wasConvertedToJpeg = isImage && finalUri !== params.uri;

  if (!wasConvertedToJpeg && typeof params.sizeBytes === "number" && params.sizeBytes > MAX_DOCUMENT_BYTES) {
    throw new Error("Document must be 5 MB or smaller.");
  }

  const finalType = wasConvertedToJpeg ? "image/jpeg" : normalizedMime;
  const finalName = wasConvertedToJpeg && !/\.jpe?g$/i.test(params.name) ? `${params.name}.jpg` : params.name;

  const form = new FormData();
  form.append("purpose", params.purpose);
  if (finalUri.startsWith("file://")) {
    form.append("file", new File(finalUri));
  } else {
    const response = await fetch(finalUri);
    const blob = await response.blob();
    form.append("file", blob, finalName || finalType);
  }

  return apiFetch<MobileApplicantDocument>(
    "/documents",
    {
      method: "POST",
      body: form,
    },
    UPLOAD_TIMEOUT_MS,
  );
}

export function submitMobileAccreditation(body: {
  targetRole: "seller" | "buyer";
  notes?: string;
  documents: { documentId: string; label: "government_id" | "business_permit" }[];
}) {
  return apiFetch<{ application: { id: string; status: string } }>("/accreditation/applications", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function sendMobileAccreditationOtp() {
  return apiFetch<{ sent?: boolean; alreadyActive?: boolean; email: string }>("/accreditation/otp/send", {
    method: "POST",
  });
}

export function verifyMobileAccreditationOtp(otp: string) {
  return apiFetch<{ activated: boolean; accountStatus: string }>("/accreditation/otp/verify", {
    method: "POST",
    body: JSON.stringify({ otp }),
  });
}
