-- Live events for accreditation, moderation reports, user status, admin permissions, feature flags, and audit logs.
-- pg_notify runs only when the transaction commits. Messages carry IDs/keys only.

CREATE OR REPLACE FUNCTION agrivive_live_accreditation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('agrivive_live', json_build_object('k', 'accreditation', 'id', NEW.id, 'u', NEW.applicant_id)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS accreditation_applications_live_event ON "accreditation_applications";
--> statement-breakpoint
CREATE TRIGGER accreditation_applications_live_event AFTER INSERT OR UPDATE ON "accreditation_applications"
  FOR EACH ROW EXECUTE FUNCTION agrivive_live_accreditation();
--> statement-breakpoint

CREATE OR REPLACE FUNCTION agrivive_live_report() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('agrivive_live', json_build_object('k', 'report', 'id', NEW.id)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS order_reports_live_event ON "order_reports";
--> statement-breakpoint
CREATE TRIGGER order_reports_live_event AFTER INSERT OR UPDATE ON "order_reports"
  FOR EACH ROW EXECUTE FUNCTION agrivive_live_report();
--> statement-breakpoint

CREATE OR REPLACE FUNCTION agrivive_live_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('agrivive_live', json_build_object('k', 'user', 'u', NEW.id)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS user_live_insert ON "user";
--> statement-breakpoint
CREATE TRIGGER user_live_insert AFTER INSERT ON "user"
  FOR EACH ROW EXECUTE FUNCTION agrivive_live_user();
--> statement-breakpoint
DROP TRIGGER IF EXISTS user_live_update ON "user";
--> statement-breakpoint
CREATE TRIGGER user_live_update AFTER UPDATE ON "user"
  FOR EACH ROW WHEN (
    OLD.role IS DISTINCT FROM NEW.role
    OR OLD.account_status IS DISTINCT FROM NEW.account_status
    OR OLD.is_active IS DISTINCT FROM NEW.is_active
    OR OLD.suspended_until IS DISTINCT FROM NEW.suspended_until
    OR OLD.name IS DISTINCT FROM NEW.name
    OR OLD.phone IS DISTINCT FROM NEW.phone
  ) EXECUTE FUNCTION agrivive_live_user();
--> statement-breakpoint

CREATE OR REPLACE FUNCTION agrivive_live_admin_perm() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('agrivive_live', json_build_object('k', 'admin_perm', 'u', COALESCE(NEW.admin_id, OLD.admin_id))::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS admin_permissions_live_event ON "admin_permissions";
--> statement-breakpoint
CREATE TRIGGER admin_permissions_live_event AFTER INSERT OR UPDATE OR DELETE ON "admin_permissions"
  FOR EACH ROW EXECUTE FUNCTION agrivive_live_admin_perm();
--> statement-breakpoint

CREATE OR REPLACE FUNCTION agrivive_live_feature_flag() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('agrivive_live', json_build_object('k', 'feature', 'key', NEW.key)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS system_feature_flags_live_event ON "system_feature_flags";
--> statement-breakpoint
CREATE TRIGGER system_feature_flags_live_event AFTER INSERT OR UPDATE ON "system_feature_flags"
  FOR EACH ROW EXECUTE FUNCTION agrivive_live_feature_flag();
--> statement-breakpoint

CREATE OR REPLACE FUNCTION agrivive_live_audit_log() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_notify('agrivive_live', json_build_object('k', 'audit', 'id', NEW.id)::text);
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER IF EXISTS audit_logs_live_event ON "audit_logs";
--> statement-breakpoint
CREATE TRIGGER audit_logs_live_event AFTER INSERT ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION agrivive_live_audit_log();
