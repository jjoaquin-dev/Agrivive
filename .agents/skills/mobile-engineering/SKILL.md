---
name: mobile-engineering
description: >-
  Workflow for building Expo / React Native seller screens, feature modules,
  and /ws/live updates in Agrivive mobile/.
---

# Mobile Engineering

## Steps
1. **Locate files:** Check `.agents/rules/architecture.md` for `mobile/app/` routes and `mobile/src/features/<feature>/`.
2. **Apply React Native best practices:** Consult `.agents/skills/mobile-engineering/vercel-react-native-skills/SKILL.md` for list performance, animations, and native navigation.
3. **Implement cleanly:** Keep screens focused on rendering, put styles in `*.styles.ts` using `mobile/src/theme/index.ts` tokens, format dates/pesos via `dates.ts` and `money.ts`, and shrink uploads via `shrinkImage.ts`.
4. **Verify:** Run `bun run typecheck` and `node ./node_modules/expo/bin/cli export --platform android` from `mobile/`.
5. **Update map:** Update `.agents/rules/architecture.md` if screens or major feature folders changed.
