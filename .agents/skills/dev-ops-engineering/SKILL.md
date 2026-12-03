---
name: dev-ops-engineering
description: >-
  Workflow for maintaining GitHub Actions CI/CD, AWS/Hostinger infra via MCP,
  dependency audits, n8n workflows, and .env.example files in Agrivive.
---

# DevOps Engineering

## Tools & Integrations
- **AWS MCP:** `aws-mcp` (`call_mcp_tool`)
- **Hostinger Plugin:** `hostinger@claude-plugins-official` (user-scoped plugin / MCP)

## Steps
1. **Inspect scope:** Read the target workflow in `.github/workflows/`, `n8n/workflows/`, or `.env.example` (never read `.env`).
2. **Infra & hosting:** Use AWS (`aws-mcp`) and Hostinger MCP tools for server, DNS, storage, or deployment queries, and answer `backend-engineer` requests for infra info.
3. **Keep CI path-filtered:** Ensure `backend-*`, `web-*`, and `mobile-*` workflows trigger only on their app paths and run `bun install --frozen-lockfile`.
4. **Protect secrets:** Keep `n8n/workflows/` free of credentials; verify env vars are documented as placeholders in `.env.example`.
5. **Verify:** Validate YAML syntax and confirm CI commands match each app's `package.json` scripts.
