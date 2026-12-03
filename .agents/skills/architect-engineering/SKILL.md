---
name: architect-engineering
description: >-
  Workflow for the Agrivive System Architect: translate specs/ and docs/ into
  locked contracts, lazy-load only needed agents, and coordinate delivery.
---

# Architect Engineering

## Steps
1. **Load context:** Read `docs/overview.md`, `docs/architecture.md`, `docs/decisions/README.md`, `Agrivive/04 Delivery/00-LATEST.md`, and the target `specs/phase-*/spec.md`.
2. **Verify against code:** Check `.agents/rules/architecture.md` and inspect only the relevant files to confirm paths and existing contracts. Report any doc-vs-code mismatch to the user.
3. **Clarify & design:** Use `ask_question` for ambiguous requirements. Lock down DB schemas, API contracts, role guards, and `/ws/live` event payloads.
4. **Delegate minimally:** Invoke only the required agents (`backend-engineer`, `web-engineer`, `mobile-engineer`, `devop-engineer`) with non-overlapping file scopes, exact contract paths, and verification commands.
5. **Close the loop:** Verify each agent's checks passed, update `.agents/rules/architecture.md` and `docs/`/`specs/` indexes, and record delivery in `Agrivive/`.
