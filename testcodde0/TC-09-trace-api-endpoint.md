# TC-09 — Trace an API Endpoint

- **Test ID:** TC-09
- **Test Objective:** Verify Code0 accurately traces a single REST API endpoint end-to-end across routing, middleware, controller validation, service logic, persistence, and response envelope.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Trace `POST /api/releases/:releaseId/runs` from Express route matching through middleware, parameter/header/body validation, business logic, database persistence, and final HTTP status codes and JSON response shape. Cite exact files.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 accurately traces:

- Mounted in `server/src/app.ts` (`app.use("/api", dependencies.runs.router)`) after `helmet()`, `createRequestContext(logger)`, `requireOrigin(APP_ORIGIN)`, `express.json({ limit: "32kb" })`, and `cookieParser()`.
- Route defined in `server/src/modules/run/run.routes.ts` (`router.post("/releases/:releaseId/runs", authenticate, controller.create)`).
- Controller (`server/src/modules/run/run.controller.ts`): validates `releaseParamsSchema`, `idempotencyKeySchema` (`idempotency-key` UUID header), `createRunRequestSchema` (`{ configuration }`), extracts `getAuthContext(request).userId`, and delegates to `service.create(...)`.
- Service (`run.service.ts`): checks release ownership (`404` if missing), idempotency key (`200` completed / `202` running), `configurationInputSchema` sensitive keys (`422 SENSITIVE_CONFIGURATION_REJECTED`), active/expired lease handling (`409 RUN_IN_PROGRESS` vs `reclaimExpired`), creates `running` run, executes checks, finalizes with `lockToken`, returns `201` with `{ data: { run: RunDto } }`.

## Actual Code0 Response

Recorded in `docs/codezero/activity-02-run-engine.md` (`Complete cross-file workflow` steps 5–13 & `Error and recovery paths`):

- Traced `server/src/modules/run/run.routes.ts` (`authenticate`), `run.controller.ts` (release ID, UUID `Idempotency-Key`, strict `{ configuration }` body), `run.service.ts` (owner-scoped release lookup, same-key replay `200`/`202`, current same-key unexpired active-run return, `409 RUN_IN_PROGRESS` on different active key, `422 SENSITIVE_CONFIGURATION_REJECTED`), `run.repository.ts` (`createRunning` with `lockToken` & 30s lease, fenced `finalizeRunning`), `run.mapper.ts` DTO output, and `201` response on initial finalization regardless of `passed`/`failed`/`error` verdict.

## Relevant Source Files

- `server/src/app.ts`
- `server/src/modules/run/run.routes.ts`
- `server/src/modules/run/run.controller.ts`
- `server/src/modules/run/run.service.ts`
- `server/src/modules/run/run.repository.ts`
- `packages/contracts/src/run.ts`

## Independent Verification Method

Inspect `app.ts`, `run.routes.ts`, `run.controller.ts`, and `run.service.ts` to verify middleware ordering, Zod schemas, HTTP codes (`200`, `201`, `202`, `404`, `409`, `422`), and response envelope.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-09-trace-api-endpoint.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Every route, validator, HTTP status (`200`/`201`/`202`/`400`/`404`/`409`/`422`), lease constant, and DTO privacy rule verified against `run.routes.ts`, `run.controller.ts`, `run.service.ts`, `run.repository.ts`, and `run.mapper.ts`. Also verified Code0 caught the post-creation race fix in commit `2a4dd26` / `77abc4d`.
