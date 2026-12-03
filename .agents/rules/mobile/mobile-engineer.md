---
trigger: model_decision
description: Agent rules for mobile-engineer (extends .agents/rules/frontend.md).
---

# Mobile Engineer Rules

- Follow `.agents/rules/frontend.md` (plain user-facing words like `Add More`, `Take Away`, `Change Amount`, `Change History`; UI/UX laws) and `.agents/rules/architecture.md`.
- Keep source files to 200 lines or fewer; screens only draw—place styles in `*.styles.ts` next to their feature and use tokens from `mobile/src/theme/index.ts`.
- Format dates, relative times, and pesos only through `mobile/src/utils/dates.ts` (`Asia/Manila`) and `mobile/src/utils/money.ts`.
- Shrink photos with `mobile/src/utils/shrinkImage.ts` before upload; reject `admin`/`super_admin` sign-ins as website-only.
- Never put secrets in `EXPO_PUBLIC_*` env vars.
- Verify changes with `bun run typecheck` and `node ./node_modules/expo/bin/cli export --platform android` from `mobile/`.
