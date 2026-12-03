import { apiRequest } from "@/src/lib/api";

export interface AuthFeaturesResponse {
  accreditation: boolean;
  registrationMode: "accreditation" | "otp";
}

export interface ApplicantDocumentRow {
  id: string;
  purpose: "accreditation_id" | "accreditation_business_permit";
  fileName: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface MyAccreditationResponse {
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
      contentType: string;
      sizeBytes: number;
      createdAt: string;
    }[];
  } | null;
  availableDocuments: ApplicantDocumentRow[];
}

export async function getAuthFeatures(): Promise<AuthFeaturesResponse> {
  try {
    return await apiRequest<AuthFeaturesResponse>("/auth/features");
  } catch {
    return { accreditation: false, registrationMode: "otp" };
  }
}

export function getMyAccreditation(signal?: AbortSignal) {
  return apiRequest<MyAccreditationResponse>("/accreditation/me", { signal });
}

export function uploadApplicantDocument(
  file: File,
  purpose: "accreditation_id" | "accreditation_business_permit",
) {
  const form = new FormData();
  form.append("file", file);
  form.append("purpose", purpose);
  return apiRequest<ApplicantDocumentRow>("/documents", {
    method: "POST",
    body: form,
  });
}

export function getMyDocumentDownload(docId: string) {
  return apiRequest<ApplicantDocumentRow & { downloadUrl: string }>(
    `/documents/${encodeURIComponent(docId)}`,
  );
}

export function submitMyAccreditation(body: {
  targetRole?: "buyer" | "seller";
  notes?: string;
  documents: { documentId: string; label: "government_id" | "business_permit" | "supporting_id" }[];
}) {
  return apiRequest<{ application: { id: string; status: string } }>("/accreditation/applications", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function sendAccreditationOtp() {
  return apiRequest<{ sent?: boolean; alreadyActive?: boolean; email: string }>("/accreditation/otp/send", {
    method: "POST",
  });
}

export function verifyAccreditationOtp(otp: string) {
  return apiRequest<{ activated: boolean; accountStatus: string }>("/accreditation/otp/verify", {
    method: "POST",
    body: JSON.stringify({ otp }),
  });
}
