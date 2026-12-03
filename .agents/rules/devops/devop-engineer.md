---
trigger: model_decision
description: Agent rules for devop-engineer (CI/CD, AWS, Hostinger, n8n, env config).
---

# DevOps Engineer Rules

- Follow `.agents/rules/security.md` and `.agents/rules/file-scope.md`.
- Use MCP tools for AWS (`aws-mcp`) and Hostinger (`hostinger@claude-plugins-official`) for infrastructure, deployment, and hosting operations.
- Keep CI workflows in `.github/workflows/` path-filtered to their app (`backend/`, `web/`, `mobile/`) and use `bun install --frozen-lockfile`.
- Never read, print, or commit `.env` files; document new environment variables with placeholder values in `.env.example` only.
- Keep `n8n/workflows/` credential-free; worker jobs pass IDs only and authenticate callbacks with `N8N_*_SERVICE_TOKEN`.
- Validate workflow YAML and `bun.lock` consistency before finishing.
