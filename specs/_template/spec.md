# Phase NN: <Name>

Up: [Specs](../README.md) · Product: [docs/overview.md](../../docs/overview.md)

- **Status:** `draft` | `approved` | `in progress` | `shipped`
- **Decisions:** [ADR NNNN](../../docs/decisions/NNNN-<slug>.md)
- **Agents needed:** `architect` | `backend-engineer` | `web-engineer` | `mobile-engineer` | `devop-engineer` (lazy-load only what is needed)

## Problem & Goal
- **Problem:** <What is broken, missing, or needed, and why?>
- **Goal:** <One sentence describing the target outcome.>

## Actors & Permissions
- **Primary actors:** `buyer` | `seller` | `admin` | `super_admin` | `system` (worker / n8n)
- **Excluded actors:** <Roles explicitly blocked from this feature; note `stakeholder` is leftover and not used>
- **Auth / Guard:** `sessionAuth` (`role`, `adminGuard`, `applicantGuard`) / public

## Scope
- **In scope:** <Bullet list>
- **Out of scope:** <Bullet list>

## Acceptance Criteria
- [ ] <Checkable statement>

## Files (Scope Boundary)
- **Change:** `<full paths from .agents/rules/architecture.md>`
- **Create:** `<full paths>`

## Contracts
### API & Typing (`backend-engineer` -> `web-engineer` / `mobile-engineer`)
- `<METHOD> /<path>` — headers, request body, response DTO, error statuses
- `/ws/live` event (if any): `<event name & payload>`

### Schema & Migration (`backend-engineer`)
- **Migration needed:** `yes` | `no` (never rewrite existing `backend/drizzle/` files)
- **Tables / columns:** <changes>

### Web / Mobile UI & State (if applicable)
- **Store (Zustand):** `<store path & state shape>`
- **Animations (GSAP, isolated):** `<web/src/components/animations/...>`
- **User action modals:** `<destructive/critical actions requiring confirmation modal>`
- **Mobbin / Design ref:** `<`.agents/design/DESIGN.md` tokens + any Mobbin layout notes>`

## Verification
- Backend: `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun`
- Web: `bun run typecheck` and `bun run build`
- Mobile: `bun run typecheck` and `node ./node_modules/expo/bin/cli export --platform android`

## Open Questions
- <Questions for the user before locking design>
