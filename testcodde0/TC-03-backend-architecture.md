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

Recorded in `docs/codezero/activity-01-architecture.md` and `docs/codezero/activity-04-quality-review.md`:

- Identified the Express modular monolith dependency pipeline (`Routes -> Controllers -> Application services -> Repositories -> Mongoose models`), plus `run.service.ts` orchestrating `readiness` and `target` modules without coupling repositories to Express or HTTP transport.
- Mapped `auth`/`users` (`auth.service.ts`, `auth.jwt.ts`), `services`/`releases` (owner-scoped CRUD + immutable run snapshot creation), `runs` (`run.service.ts`, `run.repository.ts`), `readiness` (`readiness.engine.ts`, `readiness.verdict.ts`), and `targets` (`target.http.ts`, `target.policy.ts`, `target.dns.ts`, `target.ip.ts`).

## Relevant Source Files

- `server/src/app.ts`
- `server/src/modules/auth/auth.routes.ts`
- `server/src/modules/service/service.routes.ts`
- `server/src/modules/release/release.routes.ts`
- `server/src/modules/run/run.routes.ts`
- `docs/architecture/module-boundaries.md`

## Independent Verification Method

Verify directory listing under `server/src/modules/` and confirm controller/repository/service imports conform to what Code0 describes.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-03-backend-architecture.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Dependency flow, boundary isolation, and module behavior matched `server/src/app.ts` and `docs/architecture/module-boundaries.md`. Minor omission: `health` and `demo` routers were omitted from the `activity-01` module table (noted as completeness observation).
