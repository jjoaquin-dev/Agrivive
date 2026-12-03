ALTER TYPE "role" ADD VALUE IF NOT EXISTS 'super_admin';
--> statement-breakpoint
CREATE OR REPLACE FUNCTION agrivive_role_array_has(roles "role"[], target text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT EXISTS (SELECT 1 FROM unnest(roles) AS r WHERE r::text = target);
$$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "account_status" AS ENUM ('active', 'pending_accreditation', 'suspended', 'blocked', 'deactivated');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "admin_permission" AS ENUM ('accreditation.review', 'reports.manage', 'users.warn', 'users.suspend', 'users.block');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "accreditation_status" AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "user_moderation_action" AS ENUM ('warn', 'suspend', 'lift_suspension', 'block', 'deactivate', 'lift_block');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "phone" text;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "account_status" "account_status" DEFAULT 'active' NOT NULL;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "suspended_until" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "status_reason" text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "user_single_super_admin_unique"
  ON "user" ((true))
  WHERE agrivive_role_array_has("role", 'super_admin');
--> statement-breakpoint
ALTER TABLE "user" DROP CONSTRAINT IF EXISTS "user_admin_role_exclusive";
--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_admin_role_exclusive" CHECK (
  NOT (
    (agrivive_role_array_has("role", 'admin') OR agrivive_role_array_has("role", 'super_admin'))
    AND cardinality("role") > 1
  )
);
--> statement-breakpoint
ALTER TABLE "order_reports" ADD COLUMN IF NOT EXISTS "admin_notes" text;
--> statement-breakpoint
ALTER TABLE "order_reports" ADD COLUMN IF NOT EXISTS "assigned_admin_id" text REFERENCES "user"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "order_reports" ADD COLUMN IF NOT EXISTS "reviewed_by" text REFERENCES "user"("id") ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE "order_reports" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "order_reports" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_reports_subject_status_idx" ON "order_reports" ("subject_id", "status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "admin_permissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "admin_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "permission" "admin_permission" NOT NULL,
  "granted_by" text REFERENCES "user"("id") ON DELETE SET NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "admin_permissions_admin_permission_unique" ON "admin_permissions" ("admin_id", "permission");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "admin_permissions_admin_idx" ON "admin_permissions" ("admin_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "system_feature_flags" (
  "key" text PRIMARY KEY NOT NULL,
  "enabled" boolean DEFAULT false NOT NULL,
  "description" text NOT NULL,
  "updated_by" text REFERENCES "user"("id") ON DELETE SET NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_documents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "owner_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "purpose" text NOT NULL,
  "object_key" text NOT NULL UNIQUE,
  "file_name" text NOT NULL,
  "content_type" text NOT NULL,
  "size_bytes" integer NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_documents_owner_created_idx" ON "user_documents" ("owner_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "accreditation_applications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "applicant_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "target_role" "role" NOT NULL CHECK ("target_role"::text IN ('buyer', 'seller')),
  "status" "accreditation_status" DEFAULT 'pending' NOT NULL,
  "notes" text,
  "review_note" text,
  "reviewed_by" text REFERENCES "user"("id") ON DELETE SET NULL,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "accreditation_applications_one_pending_idx"
  ON "accreditation_applications" ("applicant_id", "target_role")
  WHERE "status" = 'pending';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "accreditation_applications_status_created_idx" ON "accreditation_applications" ("status", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "accreditation_applications_applicant_created_idx" ON "accreditation_applications" ("applicant_id", "created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "accreditation_application_documents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "application_id" uuid NOT NULL REFERENCES "accreditation_applications"("id") ON DELETE CASCADE,
  "document_id" uuid NOT NULL REFERENCES "user_documents"("id") ON DELETE CASCADE,
  "label" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "accreditation_app_docs_unique" ON "accreditation_application_documents" ("application_id", "document_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "accreditation_app_docs_app_idx" ON "accreditation_application_documents" ("application_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_moderation_history" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "target_user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "actor_id" text NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
  "action" "user_moderation_action" NOT NULL,
  "report_id" uuid REFERENCES "order_reports"("id") ON DELETE SET NULL,
  "reason" text NOT NULL,
  "duration_hours" integer,
  "expires_at" timestamp with time zone,
  "previous_status" "account_status" NOT NULL,
  "new_status" "account_status" NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_moderation_history_target_created_idx" ON "user_moderation_history" ("target_user_id", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_moderation_history_report_idx" ON "user_moderation_history" ("report_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_id" text NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
  "actor_role" text NOT NULL,
  "action" text NOT NULL,
  "target_type" text NOT NULL,
  "target_id" text NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "ip_address" text,
  "user_agent" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_logs_created_idx" ON "audit_logs" ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_logs_actor_created_idx" ON "audit_logs" ("actor_id", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_logs_action_created_idx" ON "audit_logs" ("action", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_logs_target_idx" ON "audit_logs" ("target_type", "target_id");
--> statement-breakpoint
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
DROP TRIGGER IF EXISTS "audit_logs_no_update_delete" ON "audit_logs";
--> statement-breakpoint
CREATE TRIGGER "audit_logs_no_update_delete"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
