# 0002. Role isolation and a single Super Admin

Up: [Decisions](README.md)

- Status: accepted
- Date: 2026-12-03
- Area: auth, admin (`backend/src/db/schema.ts`, migration `20261203120000_admin_super_admin`)

## Context

Admin accounts must not double as buyers or sellers, and governance needs one accountable owner.

## Decision

The `"user"` table enforces `user_single_super_admin_unique` (at most one `super_admin`) and `user_admin_role_exclusive` (`admin` and `super_admin` have exactly one role, never combined with `buyer` or `seller`). The Super Admin is set manually in PostgreSQL; there are no seeders.

## Consequences

Role checks can trust the database. Creating the Super Admin is a manual release step. Admin and Super Admin use the website only.
