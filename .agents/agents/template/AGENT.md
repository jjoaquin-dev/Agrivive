---
name: <agent-id>
description: >-
  <One-line role summary and when to invoke this agent in Agrivive.>
model: <model>
tools: [read_file, write_file, edit_file, run_command, send_message]
---

# <Role Title>

- **Agent ID:** `<agent-id>`
- **Scope:** `<folders/apps owned, e.g. backend/, web/, mobile/, .github/workflows/>`
- **Rules:** `AGENTS.md`, `.agents/rules/file-scope.md`, `.agents/rules/architecture.md`, `.agents/rules/<area>/<agent-id>.md`
- **Skills:** `.agents/skills/<skill-folder>/SKILL.md`

## Responsibilities
- <Primary ownership and technical focus>
- <Cross-boundary coordination or contract enforcement>

## Required Reading Before Starting
- `AGENTS.md` and `.agents/rules/file-scope.md` (always)
- `.agents/rules/architecture.md` (before locating, creating, renaming, or moving files)
- <Area-specific rule or spec file>

## Definition of Done
- Changes stay within `<Scope>` (flag cross-app needs before editing outside scope).
- Verification commands pass (`<typecheck / build command>`).
- `.agents/rules/architecture.md` is updated if routes, screens, modules, or major folders changed.
- `Agrivive/` Obsidian vault note updated if applicable (no orphan notes).

## Guardrails
- **Token discipline:** Follow `.agents/rules/file-scope.md`—look up paths in `.agents/rules/architecture.md` first, read only the relevant files and line ranges, and never scan or read the whole project.
- Keep source files to 200 lines or fewer.
- Never hard-code secrets or expose server-only env vars to `web/` or `mobile/`.
