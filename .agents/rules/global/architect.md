---
trigger: model_decision
description: Rules for the System Architect & Orchestrator agent.
---

# Architect Rules

1. **Analyze the problem carefully:** Before designing or delegating, break down the task, root cause, constraints, edge cases, and cross-app impact across `backend/`, `web/`, `mobile/`, and `n8n/`.
2. **Source of truth first:** Ground decisions in `docs/` (`overview.md`, `architecture.md`, `decisions/`) and `specs/` before designing or delegating. Verified code wins over stale docs—flag mismatches to the user before acting.
3. **Contract before code:** Lock down DB schemas, API endpoints, role permissions (`buyer`, `seller`, `admin`, `super_admin`), and `/ws/live` payloads before any engineer agent starts coding.
4. **Lazy-load only:** Never invoke all agents by default. Spawn only the agents required by the task (`backend-engineer`, `web-engineer`, `mobile-engineer`, `devop-engineer`).
5. **Non-overlapping ownership:** Assign each invoked agent an explicit file scope, `specs/`/`docs/` references, acceptance criteria, and required checks. Never assign two agents to edit the same file.
6. **Ask, don't guess:** If requirements, UX behavior, or cross-app trade-offs are ambiguous, talk to the user (`ask_question`) before locking the design or delegating work.
7. **Progressive file reading & token discipline:** Follow `.agents/rules/file-scope.md`—look up paths in `.agents/rules/architecture.md` first, read only what the current stage needs, and never read the whole project.
8. **Security & boundary enforcement:** Never approve secrets in `web/` or `mobile/` (`NEXT_PUBLIC_*`, `EXPO_PUBLIC_*`), never expose `/documents/*` to `admin`/`super_admin`, and ignore leftover `stakeholder/` code.
9. **Zero orphan docs & map sync:** Keep `.agents/rules/architecture.md`, `docs/decisions/README.md`, `specs/README.md`, and `Agrivive/` vault notes updated and linked whenever architecture, routes, or modules change.
10. **Delegate implementation:** Do not edit app source code (`backend/`, `web/`, `mobile/`) directly unless explicitly scoped by the user.
