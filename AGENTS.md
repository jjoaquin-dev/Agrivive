# Repository Guidelines

These rules are always on. Everything else is read only when the current stage needs it.

## Progressive File Reading

Follow [`.agents/rules/file-scope.md`](.agents/rules/file-scope.md) on every task. In short:

| Stage | Read |
|---|---|
| Always | this file, `.agents/rules/file-scope.md` |
| Planning | `docs/overview.md`, `docs/architecture.md`, the matching `specs/phase-*/spec.md`, relevant ADRs in `docs/decisions/`, `Agrivive/04 Delivery/00-LATEST.md` |
| Implementing | the spec, `.agents/rules/architecture.md` (file map), the area rule (`backend.md`, `frontend.md`, `security.md`), the feature's files and their direct dependencies |
| Testing / Review | the diff, changed files, their tests, and the config that runs them |
| Never by default | `node_modules/`, build output, unrelated modules, old drafts and delivery history, other skills, `.env` files, the whole codebase |

Stage workflows: `.agents/skills/feature-planning/`, `.agents/skills/feature-implementation/`, `.agents/skills/code-review/`.

Reading a file does not authorize changing it. Edit only what the request or spec covers.

## Architecture Overview

Monorepo, one app per top-level folder, each with its own `bun.lock` and path-filtered CI in `.github/workflows/`:

| Folder | What it is | Entry point |
|---|---|---|
| `backend/` | Bun + Elysia + Drizzle (PostgreSQL) + Better Auth API, plus a scheduled-jobs worker | `backend/src/index.ts`, `backend/src/worker.ts` |
| `web/` | Next.js 16 App Router: buyer marketplace and website-only Admin/Super Admin workspace | `web/app/layout.tsx` |
| `mobile/` | Expo / React Native seller app (Expo Router) | `mobile/app/_layout.tsx` |
| `n8n/workflows/` | Promotion and social publishing workflows (no credentials) | |
| `Agrivive/` | Obsidian vault: development history and product notes | `Agrivive/04 Delivery/00-LATEST.md` |
| `docs/`, `specs/` | Agent-facing overview, system design, ADRs, and feature specs | `docs/overview.md`, `specs/README.md` |

Roles in use: `buyer`, `seller`, `admin`, `super_admin`. `stakeholder` code is leftover and not part of the current system.

Before locating, creating, renaming, or moving any file, read the full file map in [`.agents/rules/architecture.md`](.agents/rules/architecture.md). Never guess paths. When you create, rename, move, or delete a route, screen, backend module, or major feature folder, update that map before finishing.

## Following Instructions

Read the instruction the user gives and carry it out directly. Planning is already done, so do not show proposed code or wait for approval before editing.

When the user supplies a specification, treat it as the completed plan:

- Do not repeat the planning process or propose alternative designs.
- Validate the specification against the existing codebase with targeted reads only. Avoid broad exploration and do not launch planning agents.
- If the specification contradicts the codebase or itself, explain the contradiction before making any changes.
- Otherwise, implement directly and report the result.

## Core Code Rules

- TypeScript `strict: true`; two-space indentation, double quotes, semicolons, explicit imports. No formatter or linter is configured.
- Keep source files to 200 lines or fewer. Split larger files following the module conventions.
- Secrets live only in server-side `.env` files and are read through environment variables. Never hard-code them or put them in web/mobile env files. Details: [`.agents/rules/security.md`](.agents/rules/security.md).
- User-facing words are short and plain. Details: [`.agents/rules/frontend.md`](.agents/rules/frontend.md).
- Always use WebSockets for real-time updates across `backend/` (`/ws/live` via `backend/src/utils/live-events/` and `/ws/conversations`), `web/` (`web/src/lib/liveEvents.ts`, `useLiveEvent.ts`, or `usePolling.ts` with `live`), and `mobile/` (`mobile/src/features/notifications/live/useLiveSocket.ts` and `useRefreshOnSignal.ts`); never add standalone `setInterval` data polling.

## Testing Guidelines

The project owner manually tests API endpoints in Elysia OpenAPI or Postman. Do not add new automated endpoint tests unless the owner requests them. For backend changes, run `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun`. When an endpoint changes, provide its method, path, required headers, example request body, and expected response so the owner can test it. Record manual testing as complete only after the owner reports the result.

## Obsidian Vault Updates

The Obsidian vault is in `Agrivive/`. After making project changes, create or update a Markdown note in the vault with the date, what changed, why, the affected file paths, and verification performed. When creating a commit, update the same note with the commit hash and message. Group related changes in one note.

### Zero Orphan Notes Policy (No Floating Markdown Files)

Every Markdown (`.md`) file created anywhere in the vault (`Agrivive/`) MUST be connected to the vault knowledge graph. Never leave a file floating without links:

1. **Incoming Link Required**: Every new note must be linked from its appropriate index, hub, or Map of Content (MOC):
   - Dated delivery records in `Agrivive/04 Delivery/` must be linked in `Agrivive/04 Delivery/Delivery Index.md` (and its monthly sub-index such as `Delivery Index YYYY-MM.md`) and referenced in `Agrivive/04 Delivery/00-LATEST.md`.
   - Enhancement notes in `Agrivive/05 Enhancements/` must be linked in `Agrivive/05 Enhancements/Enhancements Index.md`.
   - Audit notes in `Agrivive/06 Audits and Discrepancies/` must be linked in `Agrivive/06 Audits and Discrepancies/00 Audits and Discrepancies Index.md`.
   - Documentation, test sheets, and references in `Agrivive/docs/` must be linked in `Agrivive/docs/Docs Index.md`.
   - Foundational or structural notes must be linked in `Agrivive/00 Home.md`.
2. **Outgoing / Breadcrumb Link Required**: Every note must contain at least one link pointing back to its parent index, hub, or relevant upstream note (e.g., `Up: [[Delivery Index 2026-11]]` or `Parent: [[Docs Index]]`).
3. **Verification**: After creating any vault note, verify that it has both incoming and outgoing links and that no orphan file was introduced.

Files in `docs/` and `specs/` follow the same idea: each links up to its index (`docs/decisions/README.md`, `specs/README.md`) or to `AGENTS.md`.

## Commit & Pull Request Guidelines

Recent commits use short, plain-English summaries (for example, `fixed addproduct typing issue` and `added add product route`). Use a concise subject that says what changed. For pull requests, describe the behavior, note any schema migration or configuration change, link the related issue when one exists, and include request/response examples for API changes. CI runs on pull requests targeting `main` when `backend/` changes.
