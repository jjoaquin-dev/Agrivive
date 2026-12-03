---
trigger: model_decision
description: Secrets, auth, roles, uploads, and admin access rules. Read before touching auth, permissions, documents, env config, or integrations.
paths:
  - "backend/src/modules/auth/**"
  - "backend/src/modules/admin/**"
  - "backend/src/modules/super-admin/**"
  - "backend/src/modules/documents/**"
  - "backend/src/modules/integrations/**"
  - "backend/src/plugins/**"
  - "**/.env.example"
---

# Security Rules

Up: [AGENTS.md](../../AGENTS.md) · Map: [architecture.md](architecture.md)

## Configuration & Secrets

Put all secret keys, API tokens, passwords, database credentials, and other sensitive configuration values in a server-side `.env` file, such as `backend/.env`. Read them through environment variables; never hard-code them in source, tests, documentation, or examples. Do not put secrets in mobile or web `.env` files because client builds can expose them. Ensure every `.env` file is ignored by Git and never commit or share its contents. Use an `.env.example` with placeholder values when documenting required variables. Set `DATABASE_URL` locally for PostgreSQL-backed features and Drizzle. Commit generated migration files when changing `backend/src/db/schema.ts`.

- `NEXT_PUBLIC_*` and `EXPO_PUBLIC_*` values ship to clients. Never put secrets in them.
- Never record secrets or environment values in the vault, docs, or specs.

## Access control

- Protected routes use `sessionAuth` from `backend/src/modules/auth/services/auth.session.ts` with an explicit `role`, `adminGuard`, or `applicantGuard`.
- Admin permissions are the five in `backend/src/utils/admin-permissions/`; `super_admin` holds them implicitly. Use `backend/src/utils/admin-access/` target isolation guards when an admin acts on another user.
- `/documents/*` is owner-only and blocked for `admin` and `super_admin`. Reviewers open files only through `/admin/accreditation/:id/documents/:docId`.
- Admin and Super Admin actions write to the append-only audit log (`backend/src/utils/audit-log/`).
- n8n calls `/integrations/*` with a Bearer service token (`N8N_*_SERVICE_TOKEN`); the worker sends n8n only IDs.

Background: [ADR 0002](../../docs/decisions/0002-role-isolation-single-super-admin.md), [ADR 0003](../../docs/decisions/0003-admin-vs-automated-trust.md), [ADR 0004](../../docs/decisions/0004-document-endpoint-separation.md).
