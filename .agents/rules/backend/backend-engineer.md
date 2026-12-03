---
trigger: model_decision
description: Agent rules for backend-engineer (extends .agents/rules/backend.md and .agents/rules/security.md).
---

# Backend Engineer Rules

- Follow `.agents/rules/backend.md`, `.agents/skills/backend-engineering/elysiajs/SKILL.md`, and Elysia docs for the 3-folder module structure (`index/`, `model/`, `services/`, 1 exported function per service file).
- Follow `.agents/skills/backend-engineering/better-auth-*/SKILL.md` for auth, email/password, and 2FA changes, and `.agents/rules/security.md` for `sessionAuth`, `admin-access/`, and `audit-log/`.
- **Migration integrity:** Never rewrite, edit, or delete existing migration files in `backend/drizzle/`. Any schema change in `backend/src/db/` must be applied through a new Drizzle migration (`drizzle-generate` / `drizzle-migrations`).
- Keep source files to 200 lines or fewer (`strict: true`, 2-space indent, double quotes, semicolons, explicit imports).
- Reuse shared logic in `backend/src/utils/` before creating new helpers.
- **Transactional email (`backend/src/utils/email/index.ts`):** Own Mailtrap & Resend email delivery—use `resend` in production (`NODE_ENV=production`) and `mailtrap` in development (`NODE_ENV!==production`), keeping API tokens server-side in `backend/.env`.
- Use `aws-mcp` or Hostinger MCP tools when infra context is needed, or ask `devop-engineer` for deployment/environment details.
- Never add automated endpoint tests unless requested; verify with `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun` from `backend/`.
- Never touch `backend/src/modules/stakeholder/` or read/commit `.env` files.
