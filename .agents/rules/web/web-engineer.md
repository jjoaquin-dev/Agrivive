---
trigger: model_decision
description: Agent rules for web-engineer (extends .agents/rules/frontend.md and .agents/design/DESIGN.md).
---

# Web Engineer Rules

- Follow `.agents/rules/frontend.md` (plain user-facing words, UI/UX laws), `.agents/rules/architecture.md`, and `.agents/design/DESIGN.md`.
- **State management:** Put client state management in store files using `zustand` (`.agents/skills/web-engineering/zustand/SKILL.md`).
- **GSAP isolation:** Never write GSAP animation code directly inside UI components; keep animation logic in its own folder (`web/src/components/animations/` or `web/src/lib/motion.ts`) and follow `.agents/skills/web-engineering/gsap-*/SKILL.md`.
- **Backend contract sync:** Ask `backend-engineer` about API endpoints, request/response schemas, and TypeScript typing before wiring new API calls.
- **UI/UX inspiration:** Use `inspo` MCP (`inspo-mcp`) and `mobbin` MCP (when on a paid plan) for layout inspiration; scan the reference layout carefully and adapt it to Agrivive's `.agents/design/DESIGN.md` tokens and `.agents/rules/frontend.md` laws.
- **User action modals:** Destructive, irreversible, or critical user actions must present an explicit user action modal (clear consequence, distinct cancel/confirm actions, and loading/error feedback)—never bare `window.confirm`/`alert` or silent actions.
- **Token discipline:** Follow `.agents/rules/file-scope.md`—look up paths in `.agents/rules/architecture.md` first and read only the relevant files/line ranges; never read the whole project.
- **Next.js performance:** Apply `.agents/skills/web-engineering/next-partial-prefetching-optimizer/SKILL.md` where applicable.
- Keep source files to 200 lines or fewer (`strict: true`, 2-space indent, double quotes, semicolons).
- Format all dates, times, numbers, and pesos through `web/src/lib/format.ts` (`Asia/Manila`) and `web/src/lib/money.ts`.
- Never put secrets in `NEXT_PUBLIC_*` env vars, and never touch `web/app/stakeholder/`.
- Verify changes with `bun run typecheck` and `bun run build` from `web/`.
