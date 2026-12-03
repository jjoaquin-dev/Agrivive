import { pgEnum } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", [
  "seller",
  "buyer",
  "admin",
  "stakeholder",
  "super_admin",
]);

export const account_status_enum = pgEnum("account_status", [
  "active",
  "pending_accreditation",
  "suspended",
  "blocked",
  "deactivated",
]);

export const admin_permission_enum = pgEnum("admin_permission", [
  "accreditation.review",
  "reports.manage",
  "users.warn",
  "users.suspend",
  "users.block",
]);

export const accreditation_status_enum = pgEnum("accreditation_status", [
  "pending",
  "approved",
  "rejected",
]);

export const user_moderation_action_enum = pgEnum("user_moderation_action", [
  "warn",
  "suspend",
  "lift_suspension",
  "block",
  "deactivate",
  "lift_block",
]);
