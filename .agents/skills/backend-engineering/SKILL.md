---
name: backend-engineering
description: >-
  Workflow for implementing Bun + Elysia routes, Drizzle schemas/migrations,
  Better Auth guards, and /ws/live events in Agrivive backend/.
---

# Backend Engineering

## Available Sub-Skills
- **ElysiaJS:** `.agents/skills/backend-engineering/elysiajs/SKILL.md` (read Elysia docs & follow 3-folder structure)
- **Better Auth:** `better-auth-best-practices`, `better-auth-security-best-practices`, `create-auth`, `email-and-password-best-practices`, `organization-best-practices`, `two-factor-authentication-best-practices`
- **Drizzle:** `drizzle`, `drizzle-generate`, `drizzle-migrations`, `drizzle-hints`, `drizzle-output-modes`, `drizzle-pull`, `drizzle-push`, `drizzle-responses-and-errors`

## Steps
1. **Locate files:** Check `.agents/rules/architecture.md` for existing modules (`backend/src/modules/`) and shared utilities (`backend/src/utils/`).
2. **Schema & migrations:** Update `backend/src/db/schema.ts` / `schema-enums.ts` / `schema-admin.ts`, then generate a new migration via `drizzle-generate` / `drizzle-migrations`. Never rewrite existing migration files in `backend/drizzle/`.
3. **Implement 3-folder module:**
   - `model/<feature>.ts`: Elysia validation schemas & DTO types.
   - `services/<feature>.ts`: Business logic & DB transactions (strictly 1 exported function per file).
   - `index/<feature>.ts`: Chained Elysia route with `sessionAuth` (`role`, `adminGuard`, `applicantGuard`), header schemas, and `status(...)` responses.
4. **Email & infra sync:** Route transactional emails through `backend/src/utils/email/index.ts` (`resend` in production, `mailtrap` in development). Use AWS/Hostinger MCP tools or message `devop-engineer` for infra details; answer `web-engineer` / `mobile-engineer` questions on API endpoints and typing.
5. **Verify:** Run `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun` from `backend/`.
6. **Handoff:** Update `backend/API_ENDPOINTS.md` (and `.agents/rules/architecture.md` if modules changed) and provide method, path, headers, request body, and expected response for manual testing.
