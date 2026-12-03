---
trigger: glob
globs: backend/**
paths:
  - "backend/**"
description: Backend conventions (Elysia module layout, services, commands, style). Read before planning or editing anything in backend/.
---

# Backend Rules

Up: [AGENTS.md](../../AGENTS.md) · Map: [architecture.md](architecture.md)

Module layout (`index/`, `model/`, `services/`, one exported function per service file) is defined in [architecture.md](architecture.md). Shared cross-module logic lives in `backend/src/utils/<name>/index.ts`; check there before writing new helpers. Endpoint contracts: `backend/API_ENDPOINTS.md`, `backend/README.md` (update them when an endpoint changes).

## ElysiaJS Implementation Pattern

The project-local ElysiaJS skill is at `.claude/skills/elysiajs/SKILL.md`. Consult it and the official ElysiaJS documentation when changing routes, validation, macros, plugins, or integrations. Apply project conventions in this file when choosing file names and service boundaries. Write application code in `backend/src/`, not in the installed skill.

Create a route as a chained Elysia instance in `index/<feature>.ts`. Register body schemas from `model/<feature>.ts`, define header schemas in the route options, use `sessionAuth` and the appropriate role on protected routes, and pass validated values to the matching service. Keep database transactions, stock changes, and order state transitions in services. Use `status(...)` in handlers for HTTP responses and preserve distinct error statuses from services. Keep the module's `index.ts` limited to route composition.

Current examples are `backend/src/modules/buyer/index/buyer.order.create.ts`, its matching model and service, and `backend/src/modules/seller/index/seller.scan-order.ts`. These examples describe the present implementation; follow the rules above when a feature changes.

## Build, Test, and Development Commands

Run these from `backend/`:

- `bun install --frozen-lockfile` installs the versions in `bun.lock` (also used by CI).
- `bun run dev` starts the API in watch mode at `http://localhost:3000`.
- `bunx tsc --noEmit` checks TypeScript types without writing output.
- `bun build src/index.ts --outdir dist --target bun` builds the API as CI does.

Backend tests run with `bun test` (`*.test.ts` files beside the code). Web and mobile have no tests. Run the type check and build before submitting backend changes.

## Coding Style & Naming Conventions

Follow the existing TypeScript style: two-space indentation, double-quoted strings, semicolons, and explicit imports. Keep route handlers thin; put body validation in Elysia models, header validation in routes, and database work in services. Use `camelCase` for variables and exported functions and descriptive feature-based filenames such as `buyer.order.create.ts`. Preserve the existing database schema naming where it differs from TypeScript naming. TypeScript runs with `strict: true`; no formatter or linter is configured.

Keep source code files to 200 lines or fewer for readability. When a file exceeds that limit, split it into focused files that follow the project’s module conventions.

Always use WebSockets for real-time server-to-client updates: emit IDs through `/ws/live` (`backend/src/utils/live-events/` + Postgres `LISTEN agrivive_live`, wired in `backend/src/modules/notifications/index/notifications.live.ts`) or `/ws/conversations` (`backend/src/modules/conversations/index/conversation.routes.ts`) so `web/` and `mobile/` reload via authenticated REST endpoints instead of polling.

## Testing Guidelines

The project owner manually tests API endpoints in Elysia OpenAPI or Postman. Do not add new automated endpoint tests unless the owner requests them. For backend changes, run `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun`. When an endpoint changes, provide its method, path, required headers, example request body, and expected response so the owner can test it. Record manual testing as complete only after the owner reports the result.
