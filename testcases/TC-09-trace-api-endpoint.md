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

### Route and middleware sequence

`POST /api/releases/:releaseId/runs` passes through the global order in `server/src/app.ts:31-48`: disable `x-powered-by`, set `trust proxy`, `helmet()`, `createRequestContext(logger)`, `requireOrigin(APP_ORIGIN)`, `express.json({ limit: "32kb", type: "application/json" })`, then `cookieParser()`.

For a mutating request, `requireOrigin` requires exact `Origin === APP_ORIGIN`, requires `Sec-Fetch-Site` to be `same-origin` when present, and requires JSON when a body exists (`server/src/middleware/requireOrigin.ts`). Failures are `403 ORIGIN_REJECTED` or `415 UNSUPPORTED_MEDIA_TYPE`.

`app.ts` mounts release routes at `/api/releases` before the run router at `/api`. The matching run route is declared in `server/src/modules/run/run.routes.ts:27`:

```ts
router.post("/releases/:releaseId/runs", authenticate, controller.create);
```

`createAuthenticate` reads `releaseproof_session`, returning `401 AUTH_REQUIRED` if absent and `401 INVALID_SESSION` if JWT verification fails; success stores `request.auth.userId`.

### Validation and business/persistence flow

`server/src/modules/run/run.controller.ts:15-30` performs, in order:

1. `parseResourceParams(releaseParamsSchema, request.params)`; invalid 24-hex ObjectId input becomes `400 INVALID_RESOURCE_ID`.
2. `idempotencyKeySchema.parse(request.headers["idempotency-key"])`; UUID failures become `422 VALIDATION_ERROR` through the error middleware.
3. `createRunRequestSchema.parse(request.body)`, enforcing a strict `{ configuration }` object and configuration limits.
4. `service.create(request.auth.userId, releaseId, idempotencyKey, configuration)`.

`server/src/modules/run/run.service.ts` then performs owner-scoped release lookup (`404 RELEASE_NOT_FOUND`), same-key lookup, sensitive configuration validation (`422 SENSITIVE_CONFIGURATION_REJECTED`), active-run handling (`409 RUN_IN_PROGRESS` or expired-run reclaim), release snapshot creation, and `runs.createRunning(...)`.

`run.repository.ts:110-127` persists `status: "running"`, `verdict: null`, three pending checks, pending summary, random UUID lock token, and `leaseExpiresAt = startedAt + LEASE_MS`, where `LEASE_MS = 30_000`. `run.model.ts:155-161` defines a unique `{ release, idempotencyKey }` index and a unique partial `{ release, status }` index only for `status: "running"`.

After `executeReadiness`, the service calls `calculateVerdict`/`summarizeChecks` and `finalizeRunning`. The latter atomically matches `_id`, `owner`, `status: "running"`, and `lockToken`, stores completed evidence, and unsets lock/lease fields. A duplicate key race is resolved by re-reading the idempotent record or returning `409 RUN_IN_PROGRESS`.

### Success status and JSON

- **201:** first successful finalization, regardless of verdict `passed`, `failed`, or `error`.
- **200:** an already-completed same-key replay, or a completed current record after fenced finalization returns null.
- **202:** an already-running same-key record/current record.

The controller returns:

```ts
{
  data: {
    run: service.toDto(result.run);
  }
}
```

`run.mapper.ts:114-126` maps `id`, `release`, `status`, `verdict`, `releaseSnapshot`, `checks`, `summary`, ISO `startedAt`, nullable ISO `completedAt`, and nullable `durationMs`; it omits owner ID, idempotency key, lock token, and lease expiry. `packages/contracts/src/run.ts:183-198` strictly validates this shape and requires exactly three checks.

Errors are forwarded with `next(error)`. `server/src/middleware/errorHandler.ts` emits `{ error: { code, message, details? }, requestId }`; malformed JSON is 400, oversized JSON 413, Zod errors 422, Mongoose/Mongo errors `503 DATABASE_UNAVAILABLE`, and unknown exceptions `500 INTERNAL_ERROR`.

## Relevant Source Files

- `server/src/app.ts`
- `server/src/modules/run/run.routes.ts`
- `server/src/modules/run/run.controller.ts`
- `server/src/modules/run/run.service.ts`
- `server/src/modules/run/run.repository.ts`
- `packages/contracts/src/run.ts`

## Independent Verification Method

1. Inspect `server/src/app.ts` (`lines 27-50`), `server/src/middleware/requireOrigin.ts`, `server/src/middleware/authenticate.ts`, and `server/src/middleware/errorHandler.ts` to verify global middleware order and failure normalization.
2. Trace `server/src/modules/run/run.routes.ts`, `run.controller.ts`, `run.service.ts`, `run.repository.ts`, `run.model.ts`, `run.mapper.ts`, and `packages/contracts/src/run.ts` (`lines 183-198`) to confirm validation order, lease constants, unique indexes, HTTP status selection, and DTO redaction.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-09-trace-api-endpoint.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified end-to-end across all 7 cited source files:
  - Express app configuration (`app.ts:31-48`) matches exact order: `x-powered-by` disabled -> `trust proxy` -> `helmet()` -> `createRequestContext(logger)` -> `requireOrigin(APP_ORIGIN)` -> `express.json({ limit: "32kb", type: "application/json" })` -> `cookieParser()` -> release router mounted before `app.use("/api", runs.router)`. `requireOrigin` accurately maps disallowed origin / non-`same-origin` `Sec-Fetch-Site` to `403 ORIGIN_REJECTED` and non-JSON body mutations to `415 UNSUPPORTED_MEDIA_TYPE`.
  - Route & controller sequence (`run.routes.ts:27`, `run.controller.ts:15-31`) matches exact parsing order: `authenticate` (`401 AUTH_REQUIRED`/`INVALID_SESSION`) -> `parseResourceParams(releaseParamsSchema)` (`400 INVALID_RESOURCE_ID`) -> `idempotencyKeySchema` (`422 VALIDATION_ERROR`) -> strict `createRunRequestSchema` -> `service.create`.
  - Persistence & DTO boundary match: `run.repository.ts:10,110-147` sets `LEASE_MS = 30_000`, `run.model.ts:155-161` enforces unique `{ release, idempotencyKey }` and partial unique `{ release, status }` (`status: "running"`), `finalizeRunning` fences on `_id`, `owner`, `status: "running"`, and `lockToken` with `$unset: { lockToken: 1, leaseExpiresAt: 1 }`, `201`/`200`/`202` statuses match `run.service.ts`, and `run.mapper.ts:114-127` omits `ownerId`, `idempotencyKey`, `lockToken`, and `leaseExpiresAt`.
