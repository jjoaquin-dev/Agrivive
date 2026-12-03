# Specs

Up: [AGENTS.md](../AGENTS.md) · Product: [docs/overview.md](../docs/overview.md)

One folder per phase: `phase-NN-<name>/spec.md`. When planning or implementing, read only the phase that matches the task. A spec's "Files" list is the scope boundary for implementation (see `.agents/rules/file-scope.md`).

| Phase | Area | Status |
|---|---|---|
| [phase-01-auth](phase-01-auth/spec.md) | Sign-in, registration, accreditation | shipped |
| [phase-02-admin](phase-02-admin/spec.md) | Admin and Super Admin governance | shipped, awaiting owner verification |

Features built before this folder existed (marketplace, reservations and QR pickup, boost ranking, trust, analytics, chat, live updates) are recorded in the vault (`Agrivive/04 Delivery/`) and summarized in `docs/overview.md`. Write a spec here when one of them changes next.

## Template

Copy [`_template/spec.md`](_template/spec.md) when starting a new phase (`cp -r specs/_template specs/phase-NN-<name>`):

```markdown
# Phase NN: <Name>

Up: [Specs](../README.md)

- Status: draft | approved | in progress | shipped
- Decisions: [ADR NNNN](../../docs/decisions/NNNN-<slug>.md)

## Goal
<One sentence.>

## In scope / Out of scope

## Acceptance criteria
- [ ] <Checkable statement>

## Files
Change: <full paths>
Create: <full paths>

## API
<method, path, headers, body, response>

## Schema
<migration needed: yes/no, tables and columns>

## Open questions
```
