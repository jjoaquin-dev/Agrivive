import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  account_status_enum,
  accreditation_status_enum,
  admin_permission_enum,
  roleEnum,
  user_moderation_action_enum,
} from "./schema-enums";
import { order_reports, user } from "./schema";

export const admin_permissions = pgTable(
  "admin_permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: text("admin_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    permission: admin_permission_enum("permission").notNull(),
    grantedBy: text("granted_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("admin_permissions_admin_permission_unique").on(table.adminId, table.permission),
    index("admin_permissions_admin_idx").on(table.adminId),
  ],
);

export const system_feature_flags = pgTable("system_feature_flags", {
  key: text("key").primaryKey(),
  enabled: boolean("enabled").default(false).notNull(),
  description: text("description").notNull(),
  updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const user_documents = pgTable(
  "user_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull(),
    objectKey: text("object_key").notNull().unique(),
    fileName: text("file_name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("user_documents_owner_created_idx").on(table.ownerId, table.createdAt)],
);

export const accreditation_applications = pgTable(
  "accreditation_applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicantId: text("applicant_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    targetRole: roleEnum("target_role").notNull(),
    status: accreditation_status_enum("status").default("pending").notNull(),
    notes: text("notes"),
    reviewNote: text("review_note"),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("accreditation_applications_one_pending_idx")
      .on(table.applicantId, table.targetRole)
      .where(sql`${table.status} = 'pending'`),
    index("accreditation_applications_status_created_idx").on(table.status, table.createdAt),
    index("accreditation_applications_applicant_created_idx").on(table.applicantId, table.createdAt),
  ],
);

export const accreditation_application_documents = pgTable(
  "accreditation_application_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => accreditation_applications.id, { onDelete: "cascade" }),
    documentId: uuid("document_id")
      .notNull()
      .references(() => user_documents.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("accreditation_app_docs_unique").on(table.applicationId, table.documentId),
    index("accreditation_app_docs_app_idx").on(table.applicationId),
  ],
);

export const user_moderation_history = pgTable(
  "user_moderation_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    targetUserId: text("target_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    action: user_moderation_action_enum("action").notNull(),
    reportId: uuid("report_id").references(() => order_reports.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    durationHours: integer("duration_hours"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    previousStatus: account_status_enum("previous_status").notNull(),
    newStatus: account_status_enum("new_status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("user_moderation_history_target_created_idx").on(table.targetUserId, table.createdAt),
    index("user_moderation_history_report_idx").on(table.reportId),
  ],
);

export const audit_logs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default(sql`'{}'::jsonb`)
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_actor_created_idx").on(table.actorId, table.createdAt),
    index("audit_logs_action_created_idx").on(table.action, table.createdAt),
    index("audit_logs_target_idx").on(table.targetType, table.targetId),
  ],
);
