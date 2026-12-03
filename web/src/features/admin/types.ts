export type AdminPermission =
  | "accreditation.review"
  | "reports.manage"
  | "users.warn"
  | "users.suspend"
  | "users.block";

export type AccountStatus =
  | "active"
  | "pending_accreditation"
  | "suspended"
  | "blocked"
  | "deactivated";

export const ALL_ADMIN_PERMISSIONS: {
  key: AdminPermission;
  label: string;
  description: string;
}[] = [
  {
    key: "accreditation.review",
    label: "Accreditation review",
    description: "List and view applications, inspect applicant ID documents, and approve or reject Buyer and Seller accreditation.",
  },
  {
    key: "reports.manage",
    label: "Manage reports",
    description: "List and inspect user order reports, view report evidence, and update report status including moving reports to in_review.",
  },
  {
    key: "users.warn",
    label: "Warn users",
    description: "Issue official warnings to active Buyers or Sellers who have an in_review report.",
  },
  {
    key: "users.suspend",
    label: "Suspend users",
    description: "Suspend active Buyers or Sellers for a fixed duration (requires an in_review report) and lift active suspensions.",
  },
  {
    key: "users.block",
    label: "Block or deactivate users",
    description: "Block or deactivate active or suspended Buyers or Sellers (requires an in_review report) and lift blocks or deactivations.",
  },
];

export const INVESTIGATION_PERMISSIONS: AdminPermission[] = [
  "reports.manage",
  "users.warn",
  "users.suspend",
  "users.block",
];

export interface FeatureFlagItem {
  key: "accreditation";
  enabled: boolean;
  description: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface AdminMeResponse {
  account: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    image: string | null;
    roles: string[];
    primaryRole: "super_admin" | "admin";
    accountStatus: AccountStatus;
    isActive: boolean;
    twoFactorEnabled: boolean;
    createdAt: string;
  };
  permissions: AdminPermission[];
  features: FeatureFlagItem[];
}

export interface AdminAccountSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  accountStatus: AccountStatus;
  statusReason?: string | null;
  isActive: boolean;
  twoFactorEnabled?: boolean;
  lastActiveAt?: string;
  createdAt: string;
  updatedAt?: string;
  permissions: AdminPermission[];
}

export interface PromotableBuyer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string | null;
  actorEmail: string | null;
  actorRole: "super_admin" | "admin";
  action: string;
  targetType: "admin" | "user" | "accreditation_application" | "report" | "feature_flag";
  targetId: string;
  metadata: Record<string, unknown>;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AccreditationApplicationRow {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string | null;
  applicantStatus?: AccountStatus;
  applicantAccountStatus?: AccountStatus;
  applicantRoles?: string[];
  targetRole: "buyer" | "seller";
  status: "pending" | "approved" | "rejected";
  notes: string | null;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewerName?: string | null;
  reviewedAt: string | null;
  createdAt: string;
  documents?: {
    linkId: string;
    documentId: string;
    label: string;
    purpose: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
    createdAt: string;
  }[];
}

export interface AdminReportRow {
  id: string;
  orderId: string;
  reason: string;
  details: string;
  status: string;
  resolution: string | null;
  adminNotes: string | null;
  assignedAdminId: string | null;
  reviewedBy: string | null;
  reviewerName?: string | null;
  reviewedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  orderStatus?: string;
  orderTotalAmount?: string;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  subjectId: string;
  subjectName: string;
  subjectEmail: string;
  subjectStatus?: AccountStatus;
  subjectAccountStatus?: AccountStatus;
  subjectRoles?: string[];
  evidence?: {
    id: string;
    contentType: string;
    sizeBytes: number;
    createdAt: string;
    downloadUrl: string;
  }[];
}

export interface ModeratableUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  roles: string[];
  accountStatus: AccountStatus;
  suspendedUntil: string | null;
  statusReason: string | null;
  isActive: boolean;
  emailVerified: boolean;
  lastActiveAt: string;
  createdAt: string;
  inReviewReportCount: number;
}
