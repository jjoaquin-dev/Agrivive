# 0001. Progressive file reading for AI agents

Up: [Decisions](README.md)

- Status: accepted
- Date: 2026-12-03
- Area: tooling (`AGENTS.md`, `.agents/`, `docs/`, `specs/`)

## Context

`AGENTS.md` had grown to 253 lines holding every rule for every app, and agents explored the repo broadly. Irrelevant context led to edits outside the requested feature, not just higher token use.

## Decision

Agents read in stages: always `AGENTS.md` and `.agents/rules/file-scope.md`; when planning, `docs/` and the matching `specs/` phase; when implementing, the spec's files and their direct dependencies plus the area rule; when testing, the diff, its tests, and their config. Build output, unrelated modules, old drafts, and delivery history are never read by default. Stage workflows live in `.agents/skills/feature-planning`, `feature-implementation`, and `code-review`.

## Consequences

- `AGENTS.md` keeps only always-on rules and the architecture overview. The full file map moved to `.agents/rules/architecture.md`; area rules moved to `backend.md`, `frontend.md`, `security.md`.
- New file-creating changes update `.agents/rules/architecture.md` instead of `AGENTS.md`.
- Antigravity and Codex load only `AGENTS.md` automatically, so the stage reads depend on agents following `file-scope.md`. Claude Code also auto-loads the rule files through symlinks in `.claude/rules/` (area rules scoped by `paths`).
