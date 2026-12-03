# Agrivive System Architecture

Up: [AGENTS.md](../AGENTS.md) · Product: [overview.md](overview.md) · Decisions: [decisions/README.md](decisions/README.md)

How the system works, for planning. For where files live, use [`.agents/rules/architecture.md`](../.agents/rules/architecture.md).

## Runtime

```mermaid
flowchart LR
  Mobile["mobile/ (Expo, sellers)"] --> Proxy["Caddy proxy"]
  Web["web/ (Next.js, buyers + admin)"] --> Proxy
  Proxy --> API["api: backend/src/index.ts"]
  API --> DB[("PostgreSQL")]
  Worker["worker: backend/src/worker.ts"] --> DB
  Worker --> N8N["n8n + Groq"]
  N8N -->|"Bearer service token"| API
  API --> S3["S3 (photos, private documents)"]
  API --> Push["FCM push, Resend/Mailtrap email"]
```

Deployment is `docker-compose.yml` on a VPS: `api`, `worker`, `web`, `proxy` (Caddy, `Caddyfile`).

## Backend

- **Two processes, one codebase.** `src/index.ts` serves HTTP and the `/ws/live` WebSocket. `src/worker.ts` runs `jobs/run-scheduled.ts` every 60 s (order expiry, trust processing, listing notices, price reductions, promotion eligibility, n8n webhooks, push delivery). Run exactly one worker. Some jobs also run from `index.ts`, so jobs must stay idempotent.
- **Modules** in `src/modules/<module>/` split into `index/` (routes), `model/` (body schemas), `services/` (logic, one exported function per file). Cross-module logic lives in `src/utils/<name>/`.
- **Auth.** Better Auth (email OTP, two-factor, Google for web, Expo plugin for mobile). Routes use the `sessionAuth` macro with a `role`, `adminGuard`, or `applicantGuard`.
- **Errors.** Services throw typed errors with a `statusCode`; handlers return `status(code, { message })`.
- **Database.** Drizzle schema in `src/db/schema*.ts`; timestamp-ordered migrations in `backend/drizzle/`. The app never applies migrations itself; migration is an explicit release step.
- **Live updates.** Postgres `LISTEN agrivive_live` feeds `src/utils/live-events/`, which pushes order, product, notice, and message events to clients over `/ws/live`.
- **Feature flags.** Runtime flags (currently `accreditation`) in `src/utils/feature-flags/`, toggled by the Super Admin.

## Clients

- `web/` reads the API from `NEXT_PUBLIC_API_URL`. Shared live socket in `web/src/lib/liveEvents.ts`; lists reload on events with a 60 s polling fallback.
- `mobile/` uses an authenticated client (`mobile/src/api/client.ts`) that falls back to cached reads on weak signal. Admin and Super Admin cannot sign in on mobile.

## Domain mechanisms

| Mechanism | Code | Notes |
|---|---|---|
| Boost ranking | `backend/src/utils/ahp-topsis/`, `backend/src/utils/visibility-ranking/` | Best rank not boosted in the last 6 hours |
| Reservations and pickup | `backend/src/utils/order-*`, `backend/src/utils/pickup/` | 24-hour QR; stock changes inside one transaction |
| Trust scoring | `backend/src/utils/trust/` | Weighted points; actions gated by `TRUST_ACTIONS_ENABLED` |
| Admin governance | `backend/src/utils/admin-permissions/`, `admin-access/`, `audit-log/` | See ADRs 0002 to 0004 |

Endpoint contracts: `backend/API_ENDPOINTS.md`, `backend/README.md`.
