# AUDIT_SEMANTIC — mindfleet-core-api

Audited by: Codex  
Repo: mindfleet-core-api  
Date: 2026-04-13

## 1. Server Framework & Entry Point

- Framework used: Fastify.
  Evidence: `fastify` dependency in `package.json:24-28`; `Fastify()` instantiated in `src/app/app.ts:1-7`.
- Main entry file: `src/app/server.ts`.
  Bootstrapping path:
  1. `start()` calls `buildApp()` in `src/app/server.ts:4-5`.
  2. `buildApp()` creates the Fastify instance and registers `healthRoute` in `src/app/app.ts:4-9`.
  3. `app.listen({ host, port })` starts the server in `src/app/server.ts:6`.
- Port/host configuration:
  - `HOST` env var, default `0.0.0.0` in `src/config/env.ts:1-4`
  - `PORT` env var, default `3000` in `src/config/env.ts:1-4`
- Graceful shutdown handling: NOT FOUND.
  - No `SIGINT`/`SIGTERM` handlers.
  - No `app.close()` path.
  - No shutdown hooks in `src/app/server.ts:1-13`.

## 2. Complete API Route Inventory

| Method | Path | Handler File | Handler Function | Auth Required? | Tenant-Scoped? | Notes |
|---|---|---|---|---|---|---|
| GET | `/health` | `src/routes/health.route.ts:1-5` | `healthRoute` | No | No | Returns `{ status: 'ok' }`; route registered by `buildApp()` in `src/app/app.ts:4-9`. |

## 3. Middleware Stack

### Registration Order

| Order | Registration | Evidence |
|---|---|---|
| 1 | Fastify app creation with default options | `src/app/app.ts:4-5` |
| 2 | Route plugin registration: `healthRoute` | `src/app/app.ts:7` |

### Middleware Findings

- Authentication middleware: NOT FOUND.
  - No auth plugin registration.
  - No JWT/session library configured.
  - No auth guards or hooks.
- Tenant context injection: NOT FOUND.
  - No `tenant_id` resolution path exists.
  - No request decoration or context middleware exists.
- Rate limiting: NOT FOUND.
  - No rate-limit dependency or plugin usage.
- Request validation: NOT FOUND.
  - `zod` is installed in `package.json:24-28` but unused in `src/**`.
- Error handling: NOT FOUND.
  - No `setErrorHandler`.
  - No route-local try/catch beyond startup catch.
- CORS: NOT FOUND.
  - No CORS plugin or allowed-origin configuration.
- Logging: NOT IMPLEMENTED at app level.
  - `pino` is installed in `package.json:24-28` but unused.
  - `Fastify()` is created without `logger` options in `src/app/app.ts:5`.
  - Only startup logs use `console.log` and `console.error` in `src/app/server.ts:7,10-12`.
  - Structured JSON logging: No.
  - Logged fields such as `request_id`, `tenant_id`, `user_id`: NOT FOUND.

## 4. Database Layer

- ORM/query builder used: NOT FOUND.
  - No Prisma, Drizzle, Knex, `pg`, Supabase client, or raw DB client usage in `src/**`.
- Connection pool configuration: NOT FOUND.
- `tenant_id` enforcement at query layer or RLS layer: NOT IMPLEMENTED.
  - There is no database access layer.
- Database table names referenced in queries: None.
  - No query code exists.
- Raw SQL queries that bypass ORM: None found.
- Transactions used: None found.

## 5. RLS & Tenant Isolation Implementation

- Supabase RLS used: No evidence in code.
  - No Supabase dependency in `package.json:24-28`.
  - No Supabase imports or config in `src/**`.
- `tenant_id` injected server-side or client-supplied: NOT IMPLEMENTED.
  - No tenant-resolution code path exists.
- Endpoints where `tenant_id` is accepted from request body/params: None found.
  - Current route inventory contains only `GET /health`, which accepts no body or path params.
- Does every query include a `tenant_id` filter at application layer: N/A.
  - No queries exist.
- Service-role bypasses documented and controlled: NOT FOUND in repository code.

## 6. Dispatch Engine

- Dispatch run creation implementation: NOT FOUND.
- Planning algorithm: NOT FOUND.
  - No clustering, assignment, scoring, or dispatch compute code exists.
- Dispatch engine synchronous or async: NOT IMPLEMENTED.
- Async job queue: NOT FOUND.
  - No Bull, BullMQ, `pg-boss`, Redis queue, or custom worker code in `src/**`.
- Trigger after approval: NOT FOUND.
- Dispatch computation isolated from AI calls: NOT IMPLEMENTED.
  - No dispatch layer and no AI layer exist in code.
- Output schema of a dispatch plan: NOT FOUND.

## 7. Inventory & FIFO System

- FIFO allocation implementation: NOT FOUND.
- Inventory allocation atomic / transaction-wrapped: NOT IMPLEMENTED.
- Double-allocation prevention under concurrent requests: NOT IMPLEMENTED.
- Stock sufficiency check before dispatch planning: NOT FOUND.
- Inventory movements logged to event table: NOT IMPLEMENTED.

## 8. AI / LLM Integration

- LLM providers integrated: None.
- Intent parsing flow: NOT FOUND.
- Prompt registry / versioning system: NOT FOUND.
- AI costs tracked per tenant: NOT IMPLEMENTED.
- Hard token caps per tenant: NOT IMPLEMENTED.
- LLM writes directly to DB: No evidence, because no LLM integration exists.
- Tools/functions the LLM can access: None implemented.

## 9. Event Journal / Audit Log

- Events table: NOT FOUND.
- Append-only enforcement: NOT IMPLEMENTED.
- Entity types logged: None.
- Every write operation covered by event log entry: No.
  - No write operations exist.
- Events currently missing: All operational events are missing, including dispatch lifecycle, inventory movements, invoice/payment events, AI usage/tool events, auth/security events, and request correlation events.

## 10. Authentication & Authorization

- Auth provider: NOT FOUND.
  - No Supabase Auth, Auth0, custom JWT, session middleware, or user model in `src/**`.
- Role enforcement (`Admin`/`Manager`/`Staff`): NOT FOUND.
- `GET /me` endpoint: NOT FOUND.
- Unprotected endpoints:
  - `GET /health`
- Token refresh handling: NOT FOUND.

## 11. Invoice & Payment Engine

- Invoice generation: NOT FOUND.
- Batch invoice creation: NOT FOUND.
- Payment recording: NOT FOUND.
- Outstanding balance calculation: NOT FOUND.
- Financial mutations event-logged: NOT IMPLEMENTED.

## 12. Configuration & Environment

### Environment Variables Required by Code

| Variable | Required at Runtime? | Default | Evidence |
|---|---|---|---|
| `HOST` | No | `0.0.0.0` | `src/config/env.ts:2` |
| `PORT` | No | `3000` | `src/config/env.ts:3` |

### Findings

- Validation layer for env vars at startup: NOT FOUND.
- `.env` loading: NOT IMPLEMENTED in app code.
  - `dotenv` is installed in `package.json:24-28` but never imported.
- Secrets ever logged:
  - No explicit secret logging found.
  - Raw startup errors are emitted with `console.error(error)` in `src/app/server.ts:10-12`; there is no redaction layer.

## 13. Error Handling & Observability

- Centralized error handling: NOT FOUND.
- Structured errors (`code`, `message`, `context`): NOT IMPLEMENTED.
- Observability instrumented:
  - Request ID: NOT FOUND
  - `tenant_id` in logs: NOT FOUND
  - `user_id` in logs: NOT FOUND
  - Structured request logging: NOT FOUND
  - Metrics/tracing: NOT FOUND
- Unhandled promise rejections:
  - Startup rejection is caught by `start().catch(...)` in `src/app/server.ts:10-12`.
  - No `process.on('unhandledRejection')` handler exists.
  - No global rejection/exception observability exists.

## 14. Test Coverage Assessment

- Test files present: 1
  - `tests/health.test.ts`
- What is tested:
  - Nothing.
  - `tests/health.test.ts:1` contains only `// Placeholder health route test.`
- Test execution status:
  - `npm test` fails.
  - Vitest reports `No test suite found in file /workspaces/mindfleet-core-api/tests/health.test.ts`.
- Test types present:
  - Unit: No
  - Integration: No
  - E2E: No
- RLS tested: No.
- Dispatch planning tested with deterministic fixtures: No.
- What is NOT tested that should be:
  - Route registration and HTTP behavior
  - Env parsing and startup failure behavior
  - Authentication and authorization
  - Tenant isolation and cross-tenant denial paths
  - RLS regression coverage
  - Dispatch lifecycle and async worker flow
  - FIFO allocation and concurrency control
  - Event journaling
  - Invoice/payment calculations
  - AI metering, caps, and tool-validation controls
  - Error handling and observability hooks

## 15. Critical Issues Found

| Severity | Issue | Location | Recommended Fix |
|---|---|---|---|
| Critical | Repository does not implement the backend capabilities described in the repo purpose and KB scope; the runtime surface is only an unauthenticated health endpoint. | Repository-wide; `git ls-files` shows only `src/app/app.ts`, `src/app/server.ts`, `src/config/env.ts`, `src/routes/health.route.ts`, `tests/health.test.ts` under source/test. | Implement the actual service layers in reviewable phases: auth/tenant context, database layer, dispatch lifecycle, inventory, journal, invoicing, and tests. |
| High | Accepted KB architecture requires asynchronous dispatch compute, but no `POST /dispatch_runs`, job queue, worker, or status model exists. | Repository-wide; no dispatch code in `src/**`. | Implement `POST /dispatch_runs` as enqueue-only, add worker execution path, terminal states, and polling/status endpoints per ADR-COMPUTE-001. |
| High | No authentication, authorization, or tenant isolation exists anywhere in the API surface. | `src/**`; only `GET /health` exists in `src/routes/health.route.ts:3-4`. | Add authenticated request context, server-derived `tenant_id`, role enforcement, and tenant-safe data access before exposing operational endpoints. |
| High | No database access layer, RLS integration, transaction boundaries, or event journal exists, leaving all KB-governed persistence requirements unimplemented. | Repository-wide; no DB code in `src/**`. | Add a tenant-safe persistence layer with explicit transactions, append-only journal writes, and regression tests for isolation. |
| High | Automated tests are effectively absent, and the committed test suite fails. | `tests/health.test.ts:1`; `npm test` fails with “No test suite found”. | Replace placeholder file with real unit/integration tests and make `npm test` pass in CI before adding functionality. |
| Medium | Observability is missing: no structured logger, no request correlation IDs, no centralized error handler, and no graceful shutdown hooks. | `src/app/app.ts:5`; `src/app/server.ts:4-12`. | Enable Fastify logger, add request correlation, centralized error handling, metrics/tracing hooks, and shutdown signal handling. |
| Medium | Environment configuration is unvalidated; `dotenv` is installed but unused. | `src/config/env.ts:1-4`; `package.json:24-28`. | Add startup env validation and deterministic config loading with explicit failure messages. |

## 16. What Is Documented in KB But NOT Implemented

| KB Requirement | KB Evidence | Repo Status | Gap |
|---|---|---|---|
| Async dispatch worker (`POST /dispatch_runs` → background job → completion notification) | `ADR-COMPUTE-001 Asynchronous Dispatch Compute Architecture` (`31c76485bdd680a68b41e5cdbefbaf9a`) requires enqueue-only API plus background workers; `📦 Backend Core — mindfleet-api` (`32476485bdd681b19775f652fb407406`) lists dispatch lifecycle as near complete. | NOT IMPLEMENTED | No dispatch endpoint, no queue, no worker, no job state model, no completion notification path. |
| Route versioning with `dispatch_version` field | `MindFleet First Dispatch Experience` (`31c76485bdd6811c8853fd32a1c7a3ea`) requires approved version display; `Dispatch Version Drift` (`31c76485bdd6814fa5b0d956e5c50263`) requires version pinning; `API Contract: Override Dispatch Run` (`31a76485bdd680b2bf12ec6ad5482014`) requires immutable version bumps. | NOT IMPLEMENTED | No dispatch entities, no `dispatch_version` field, no version-aware routes, no override flow. |
| `dispatch_route_cache` table implementation | `dispatch_route_cache` spec (`31c76485bdd681cb93b0e51b711b7164`) defines schema, indexes, RLS, and immutability. | NOT IMPLEMENTED | No database layer, no table definitions, no route cache reads/writes, no RLS policies in repo. |
| Per-tenant AI token metering and hard caps | `AI Budgeting & Token Metering` (`31c76485bdd68130b0fbfcd9b73b3541`) requires per-tenant counters and blocking; `AI Orchestration Control Plane` (`31c76485bdd681a18f50fe4c4f65da32`) requires soft/hard caps. | NOT IMPLEMENTED | No AI ingress, no metering interceptor, no counters, no tenant budgets, no block behavior. |
| Prompt registry table (`llm_prompts`) with versioning | `AI Orchestration Control Plane` (`31c76485bdd681a18f50fe4c4f65da32`) requires prompt/template governance and versioned resolution. | NOT IMPLEMENTED | No AI control plane, no prompt registry storage, no version resolution path. |
| Tool invocation logging (`tool_name`, `parameters`, `tenant_id`, `user_id`) | `AI Orchestration Control Plane` (`31c76485bdd681a18f50fe4c4f65da32`) requires journaling for `ai.tool_executed` and related telemetry. | NOT IMPLEMENTED | No AI tool execution framework and no audit table/logging for tool calls. |
| Feature flag framework (storage + evaluation path) | `AI Orchestration Control Plane` (`31c76485bdd681a18f50fe4c4f65da32`) lists feature flags as upstream dependency and rollout control. | NOT IMPLEMENTED | No feature-flag storage, evaluation middleware, or rollout enforcement path. |
| RLS automated regression tests in CI | KB RLS posture is explicit in `dispatch_route_cache` (`31c76485bdd681cb93b0e51b711b7164`); user-provided audit checklist requires automated regression tests in CI. | NOT IMPLEMENTED | No RLS tests, no DB tests, and no `.github/workflows/*` CI workflow files exist. |
| Request correlation IDs end-to-end | `AI Budgeting & Token Metering` (`31c76485bdd68130b0fbfcd9b73b3541`) governance checklist requires `request_id`; `AI Orchestration Control Plane` (`31c76485bdd681a18f50fe4c4f65da32`) requires traceability end-to-end. | NOT IMPLEMENTED | No request ID generation, propagation, logging, or response correlation in the API. |
| LLM cost tracking per tenant per day | `AI Budgeting & Token Metering` (`31c76485bdd68130b0fbfcd9b73b3541`) requires rolling daily/monthly counters and per-request cost estimation. | NOT IMPLEMENTED | No cost catalog, no daily counters, no tenant usage ledger, no reporting endpoints. |
