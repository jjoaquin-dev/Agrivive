# 0005. Keep `backend/`, `web/`, `mobile/` at the repo root

Up: [Decisions](README.md)

- Status: accepted
- Date: 2026-12-03
- Area: repo layout

## Context

An `apps/web` + `apps/api` layout was considered while setting up the AI context structure (ADR 0001).

## Decision

Keep the three app folders at the root. Only `.agents/`, `docs/`, and `specs/` were added.

## Consequences

CI path filters (`.github/workflows/*`), `docker-compose.yml`, `Caddyfile`, deploy scripts, and EAS config keep working unchanged.
