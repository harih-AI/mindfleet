# AGENTS.md

## Repository Role
`mindfleet-core-api` is a backend repository for MindFleet.

Owns: Owns backend services, APIs, domain workflows, and service-level operational standards.
Out of scope: Infrastructure platform governance, frontend UI implementation, and model-training pipelines.

## Source of Truth
- Notion KB is the source of truth for architecture, specifications, ADRs, API contracts, runbooks, and governance context.
- Asana is the source of truth for execution status, task sequencing, ownership, and dependencies.
- GitHub is the source of truth for code changes, pull requests, and review history.

## MCP Usage Rule
- Hard rule: use the connected Notion MCP server whenever a task depends on architecture, specifications, ADRs, API contracts, runbooks, data model governance, or execution constraints documented in the KB.
- Do not guess when the KB likely contains the answer.

## Change Scope Rules
- Prefer minimal diffs.
- Do not modify unrelated files.
- Avoid opportunistic refactors.
- Do not introduce new tools, frameworks, or infrastructure choices unless explicitly requested.
- Do not change governance files unless the task is specifically about governance.

## Traceability Rules
- Preserve linkage to Asana task IDs where available.
- Preserve linkage to KB artifact IDs where available.
- Keep commits and PRs reviewable and traceable.

## Safety Rules
- Never commit secrets.
- Never bypass validation intentionally.
- Never weaken branch, PR, or review governance.
- Surface uncertainty when architectural or operational constraints are undocumented.

## Working Style
- Be concise.
- Explain assumptions.
- Surface risks before major changes.
- Prefer deterministic, reviewable changes over broad rewrites.
