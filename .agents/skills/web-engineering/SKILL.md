---
name: web-engineering
description: >-
  Workflow for building Next.js 16 App Router pages, marketplace/admin UI,
  Zustand stores, and isolated GSAP animations in Agrivive web/.
---

# Web Engineering

## Available Sub-Skills & Design Specs
- **Design system:** `.agents/design/DESIGN.md` (from `web/tailwind.config.ts`, `web/src/styles/tokens.css`, `web/app/globals.css`)
- **State management:** `.agents/skills/web-engineering/zustand/SKILL.md`
- **GSAP animations:** `gsap-core`, `gsap-react`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-performance`, `gsap-plugins`, `gsap-frameworks`, `gsap-utils`
- **Next.js optimization:** `.agents/skills/web-engineering/next-partial-prefetching-optimizer/SKILL.md`

## Steps
1. **Locate & align:** Check `.agents/rules/architecture.md` for `web/app/` and `web/src/features/`. Ask `backend-engineer` about API endpoints and TypeScript typing before wiring new requests.
2. **UI/UX inspiration:** Use `inspo` MCP (and `mobbin` MCP when available) for layout inspiration; scan the reference layout carefully and adapt it to `.agents/design/DESIGN.md` and `.agents/rules/frontend.md`.
3. **State, modals & animations:** Write client state in Zustand store files. Gate destructive/critical user actions behind explicit user action modals. Keep all GSAP code out of UI components—place it in `web/src/components/animations/` (or `web/src/lib/motion.ts`).
4. **Implement cleanly:** Format dates/numbers/pesos via `web/src/lib/format.ts` and `web/src/lib/money.ts`; wire live updates via `liveEvents.ts`, `useLiveEvent.ts`, and `usePolling.ts`.
5. **Verify:** Run `bun run typecheck` and `bun run build` from `web/`.
6. **Update map:** Update `.agents/rules/architecture.md` if routes or major feature folders changed.
