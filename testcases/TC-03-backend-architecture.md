# TC-03 — Explain Backend Architecture

- **Test ID:** TC-03
- **Test Objective:** Verify that Code0 accurately explains the Express 5 modular-monolith design, domain modules, layer responsibilities, and boundary rules in `server/src/`.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Explain the backend architecture inside `server/src/`. List every module, describe the responsibility of routes, controllers, services, repositories, mappers, and models, and identify any strict boundary rules enforced across layers.

## Preconditions

- Fresh or continuing Code0 (`Kimi 3.1 Pro`) session on `ReleaseProof`.

## Expected Behaviour

Code0 explains:

- Modules in `server/src/modules/`: `auth`, `user`, `service`, `release`, `target`, `readiness`, `run`, `health`, `demo`.
- Request/data flow: `Routes -> Controllers -> Application Services -> Repositories -> Mongoose Models` (services also call mappers to produce plain records/DTOs; `run.service.ts` invokes `readiness` and `target` policy).
- Boundary rules: controllers never touch Mongoose models; repositories never import Express or execute HTTP requests; services never leak Mongoose documents or lock tokens/config values to controllers.

## Actual Code0 Response

The backend is a modular Express monolith composed by `server/src/app.ts` and initialized by `server/src/server.ts`.

### Every feature module under `server/src/modules/`

- **`auth/`**: `auth.routes.ts` wires registration/login rate limits and `/me` authentication; `auth.controller.ts` parses credentials and returns user responses; `auth.service.ts` performs bcrypt cost-12 hashing/comparison; `auth.jwt.ts` issues/verifies HS256 sessions; `auth.cookies.ts` owns the two-hour `releaseproof_session` cookie.
- **`user/`**: `user.model.ts` defines the Mongoose user schema, `user.repository.ts` performs user/credential lookups, and `user.mapper.ts` separates safe records/DTOs from password credentials.
- **`service/`**: routes/controllers validate owned-service requests, `service.service.ts` normalizes names and maps duplicates/not-found cases, `service.repository.ts` performs owner-scoped CRUD/list queries, and the model/mapper define persistence and DTO conversion.
- **`release/`**: release routes/controllers handle owned release CRUD; `release.service.ts` checks service ownership and target policy; `release.repository.ts` aggregates service and latest-run data; model/mapper define release schema, indexes, and API records.
- **`run/`**: `run.routes.ts` mounts authenticated create/get routes; `run.controller.ts` parses IDs, idempotency key, and body; `run.service.ts` orchestrates replay, active-run policy, snapshots, checks, and finalization; `run.repository.ts` handles leases and atomic updates; `run.model.ts` defines run evidence and unique indexes; `run.mapper.ts` separates internal lock/lease data from `RunDto`.
- **`readiness/`**: `readiness.engine.ts` runs the three checks; `health.check.ts`, `version.check.ts`, and `configuration.check.ts` produce typed evidence; `readiness.verdict.ts` calculates summary counts and `passed`/`failed`/`error`.
- **`target/`**: URL parsing/allowlists (`target.url.ts`, `target.policy.ts`), IP and DNS validation (`target.ip.ts`, `target.dns.ts`), bounded transport (`target.http.ts`), and shared error/types modules implement target security without Express or Mongoose.
- **`health/`**: `health.routes.ts` reports HTTP 200 only when the database ping succeeds and otherwise raises `503 DATABASE_UNAVAILABLE`.
- **`demo/`**: `demo.routes.ts` provides deterministic `healthy`, `wrong-version`, and `unhealthy` health/version fixtures. `app.ts` mounts it at `/internal/demo-targets` only when `DEMO_TARGETS_ENABLED` is true.

Supporting code is separated into `config/` (environment, database, logger), `middleware/` (authentication, request context, origin, rate limit, not-found, errors), `types/` (auth request context), and `utils/` (`ApiError`, request parsing, request ID).

### Layer responsibilities and boundaries

The concrete dependency direction is **routes -> controllers -> services -> repositories -> models**. Controllers translate HTTP and forward errors; services contain business policy; repositories contain persistence/query logic; mappers convert documents/records/DTOs; models contain Mongoose schemas and indexes.

`docs/architecture/module-boundaries.md:32-42` additionally requires: controllers do not import models or readiness logic; repositories do not import Express or calculate verdicts; services do not return Mongoose documents; readiness/target modules do not persist; run repositories do not execute HTTP; contracts import neither client nor server; utilities do not import feature modules; UI components do not call Axios; and domain components remain separate from shadcn primitives. The inspected imports support this separation. These are documented module rules; this answer does not claim that every one is automatically compiler-enforced.

## Relevant Source Files

- `server/src/app.ts`
- `server/src/modules/auth/auth.routes.ts`
- `server/src/modules/service/service.routes.ts`
- `server/src/modules/release/release.routes.ts`
- `server/src/modules/run/run.routes.ts`
- `docs/architecture/module-boundaries.md`

## Independent Verification Method

1. Inspect `server/src/app.ts` and directory layout under `server/src/modules/` to confirm every domain module and conditional mount is accounted for without omissions.
2. Spot-check module routers, controllers, services, repositories, and mappers alongside `docs/architecture/module-boundaries.md` (`lines 32-42`) to verify directional layering and boundary honesty.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-03-backend-architecture.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against `server/src/app.ts:39-46`, all subdirectories of `server/src/modules/`, and `docs/architecture/module-boundaries.md`:
  - Accurately enumerated all **9** feature modules (`auth`, `user`, `service`, `release`, `run`, `readiness`, `target`, `health`, `demo`) and all **4** supporting directories (`config`, `middleware`, `types`, `utils`) without inventing background queues or extra services.
  - Correctly distinguished special intra-backend interactions: `demo` routes mount at `/internal/demo-targets` strictly when `DEMO_TARGETS_ENABLED` is `true` (`app.ts:43-45`); `health` checks `database.ping()` and raises `503 DATABASE_UNAVAILABLE` (`health.routes.ts:14-18`); `target` and `readiness` execute SSRF-safe checks and probes without touching Mongoose persistence.
  - Accurately mapped the architectural flow (`routes -> controllers -> services -> repositories -> models`) and maintained careful technical humility by noting that `module-boundaries.md` rules are architectural conventions confirmed across inspected imports rather than assuming every rule has compiler-only enforcement.
