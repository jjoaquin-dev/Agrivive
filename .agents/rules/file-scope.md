---
trigger: always_on
description: Progressive file-reading policy. Decides which files an agent may read at each stage of a task.
---

# File Scope: Progressive Reading

Up: [AGENTS.md](../../AGENTS.md)

Read only what the current stage needs. The point is not just fewer tokens: a file you read is a file you may act on, so irrelevant context leads to irrelevant changes.

## Stages

| Stage | Read | Stop before |
|---|---|---|
| **Always** | `AGENTS.md`, this file | anything else until the task is clear |
| **Planning** | `docs/overview.md`, `docs/architecture.md`, the matching `specs/phase-*/spec.md`, `docs/decisions/README.md` and only the ADRs it lists for the area, `Agrivive/04 Delivery/00-LATEST.md` | source code beyond the map lookups needed to confirm a path exists |
| **Implementing** | the spec being built, `.agents/rules/architecture.md` to locate files, the rule file for the area (`backend.md`, `frontend.md`, `security.md` when auth, secrets, uploads, or permissions are touched), the files the feature changes, and their **direct** dependencies (files they import and files that import them) | second-level dependencies, sibling modules, other features |
| **Testing / Review** | the diff, the changed files, the tests beside them (`*.test.ts`), and the config that runs them (`backend/package.json`, `backend/tsconfig.json`, the matching `.github/workflows/*-ci.yml`) | unrelated tests, other apps' config |

A stage's reads include the stages above it. Use the skills for each stage: `feature-planning`, `feature-implementation`, `code-review` in `.agents/skills/`.

## Never by default

Do not open or search these unless the user names them or the task cannot be done without them:

- `node_modules/`, `dist/`, `backend/dist/`, `.next/`, `.expo/`, `build/`, lock files (`bun.lock`, `package-lock.json`)
- `graphify-out/`, `references/`, `hero-animation/`, `animations/`, `qa/`, `deploy/`, root `*.svg` and `*.pdf`
- `backend/drizzle/` history (read only the newest migration, and only when the schema changes)
- `backend/src/modules/stakeholder/`, `web/app/stakeholder/` (leftover, not in the current system)
- `Agrivive/04 Delivery/` dated records, `Agrivive/05 Enhancements/`, `Agrivive/06 Audits and Discrepancies/`, `Agrivive/docs/` PDFs and decks (old drafts and history)
- `.agents/skills/*` and `.claude/skills/*` other than the skill being used
- `.env`, `.env.*` (never read secrets; read `.env.example` instead)
- the whole codebase: no repo-wide `grep`, `find`, or `ls -R` without a path from the map

## Widening scope

When the stage's files are not enough:

1. Name the file you need and why, in one line, before opening it.
2. Prefer a targeted search inside one known folder over a repo-wide one.
3. If the needed file belongs to another module or app, say so: the task may be bigger than asked. Ask before editing it.

Reading a file does not authorize changing it. Edit only files that the request or spec covers, plus the map, docs, and vault notes those changes require.

## When docs and code disagree

Verified code wins over any note, spec, or ADR. Report the mismatch; do not "fix" code to match a stale document without asking.
