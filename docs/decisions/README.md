# Architecture Decision Records

Up: [docs/architecture.md](../architecture.md) · [AGENTS.md](../../AGENTS.md)

One file per lasting decision. When planning, read only the ADRs whose area matches the feature. Unresolved questions from the capstone proposal stay in the vault (`Agrivive/04 Delivery/Open Decisions.md`).

| # | Decision | Area | Status |
|---|---|---|---|
| [0001](0001-progressive-file-reading.md) | Progressive file reading for AI agents | tooling | accepted |
| [0002](0002-role-isolation-single-super-admin.md) | Role isolation and a single Super Admin | auth, admin | accepted |
| [0003](0003-admin-vs-automated-trust.md) | Admin moderation and automated trust coexist | trust, admin | accepted |
| [0004](0004-document-endpoint-separation.md) | Applicant and reviewer document endpoints are separate | documents, admin | accepted |
| [0005](0005-keep-app-folders-at-root.md) | Keep `backend/`, `web/`, `mobile/` at the repo root | repo layout | accepted |

## Template

Copy into `NNNN-<slug>.md`, then add a row above.

```markdown
# NNNN. <Decision>

Up: [Decisions](README.md)

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Area: <module or app>

## Context
<What forced the decision. Facts, not opinions.>

## Decision
<What we do.>

## Consequences
<What gets easier, what gets harder, what code enforces it.>
```
