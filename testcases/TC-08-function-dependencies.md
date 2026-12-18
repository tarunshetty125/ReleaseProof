# TC-08 — Identify Function Dependencies

- **Test ID:** TC-08
- **Test Objective:** Verify Code0 traces both direct and downstream internal/external dependencies of `run.service.ts`'s `create(...)` method.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Inspect `create(...)` inside `server/src/modules/run/run.service.ts`. List all of its injected collaborators, utility/contract dependencies, and downstream target/readiness/database functions it invokes in order.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 identifies:

- Injected collaborators: `runs: RunRepository`, `releases: ReleaseRepository`, `policy: TargetPolicy`.
- Contract/error deps: `configurationInputSchema`, `SENSITIVE_CONFIGURATION_MESSAGE` from `@releaseproof/contracts`, `mongoose.mongo.MongoServerError`, `ZodError`, `ApiError`.
- Readiness deps: `executeReadiness`, `calculateVerdict`, `summarizeChecks` (and via `executeReadiness`: `createHealthCheck`, `createVersionCheck`, `evaluateConfiguration`, `requestTarget`).
- Mapper/DTO dep: `toRunDto` in `run.mapper.ts`.
- Repository methods invoked: `releases.findById`, `runs.findByIdempotencyKey`, `runs.findActiveByRelease`, `runs.reclaimExpired`, `runs.createRunning`, `runs.finalizeRunning`, `runs.findById`.

## Actual Code0 Response

`create(...)` is the method returned by `createRunService(runs, releases, policy)` in `server/src/modules/run/run.service.ts:24-134`.

### Injected collaborators

- `runs: RunRepository`: idempotency lookup, active-run lookup/reclaim, creation, finalization, and retrieval.
- `releases: ReleaseRepository`: owner-scoped release lookup and release snapshot source.
- `policy: TargetPolicy`: injected demo/public allowlist policy passed into readiness execution.

`create` accepts `ownerId: string`, `releaseId: string`, `idempotencyKey: string`, and `configuration: ConfigurationInput`, returning `Promise<RunCreationResult>` where `RunCreationResult` contains a `RunRecord` and `httpStatus: 200 | 201 | 202`.

### Utility and contract dependencies

Imports at `run.service.ts:1-13` provide `configurationInputSchema`, `SENSITIVE_CONFIGURATION_MESSAGE`, `ConfigurationInput`, `ReleaseSnapshot`, `mongoose.mongo.MongoServerError` for duplicate-key code `11000`, `ZodError`, `ApiError`, `executeReadiness`, `calculateVerdict`, `summarizeChecks`, and `toRunDto`. `toRunDto` is exposed as the service's `toDto` member for the controller; it is not called inside `create`.

### Downstream invocation order

1. `releases.findById(ownerId, releaseId)`; null becomes `404 RELEASE_NOT_FOUND`.
2. `runs.findByIdempotencyKey(ownerId, releaseId, idempotencyKey)`; an existing record returns immediately as 200 if completed or 202 if running.
3. `configurationInputSchema.parse(configuration)`; sensitive issues become `422 SENSITIVE_CONFIGURATION_REJECTED`, while other errors propagate.
4. `runs.findActiveByRelease(releaseId)`. An unexpired active record returns an existing same-owner/same-key result, otherwise throws `409 RUN_IN_PROGRESS`; an expired record is passed to `runs.reclaimExpired(ownerId, active.id, now)`.
5. A `ReleaseSnapshot` is built from release ID, service ID, version, environment, target, and required config keys.
6. `runs.createRunning(ownerId, releaseId, idempotencyKey, snapshot)` persists the running record. On Mongo duplicate key `11000`, the service calls `runs.findByIdempotencyKey(...)`; a found duplicate is returned, otherwise the error becomes `409 RUN_IN_PROGRESS`.
7. `executeReadiness(...)` runs health, version, and configuration checks. Its downstream modules are `createHealthCheck`, `createVersionCheck`, and `evaluateConfiguration`; the default network path is `requestTarget` -> `buildTargetRequestUrl` -> `resolveTargetAddress` -> bounded Node HTTP/HTTPS transport.
8. After checking the running record's `lockToken`, the service evaluates `calculateVerdict(checks)` and `summarizeChecks(checks)` as part of the input to `runs.finalizeRunning(...)`.
9. `runs.finalizeRunning(...)` performs the fenced atomic completion. A non-null record returns HTTP 201.
10. If finalization returns null, `runs.findById(ownerId, running.id)` reloads the current record; missing becomes an ordinary `Error`, otherwise it returns 200 or 202 through `completedResult`.

The separate `get(ownerId, runId)` method calls `runs.findById` and maps null to `404 RUN_NOT_FOUND`.

## Relevant Source Files

- `server/src/modules/run/run.service.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/target/target.http.ts`

## Independent Verification Method

1. Inspect `server/src/modules/run/run.service.ts` (`lines 1-134`) import statements, dependency-injection parameters (`runs`, `releases`, `policy`), and every sequential call in `create(...)` and `get(...)`.
2. Trace downstream modules (`run.repository.ts`, `readiness.engine.ts`, `readiness.verdict.ts`, `target.policy.ts`, `target.dns.ts`, and `target.http.ts`) to confirm every invoked helper and fallback error path matches.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-08-function-dependencies.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified line-by-line against `server/src/modules/run/run.service.ts:1-134` and downstream implementations:
  - Injected parameters match (`runs: RunRepository`, `releases: ReleaseRepository`, `policy: TargetPolicy`), returning `create`, `get`, and `toDto` (`run.service.ts:24-133`), with `RunCreationResult` typed as `httpStatus: 200 | 201 | 202`.
  - Contract, Mongoose, and readiness imports (`lines 1-13`) match cleanly: `configurationInputSchema`, `SENSITIVE_CONFIGURATION_MESSAGE`, `mongoose.mongo.MongoServerError` (duplicate key `11000`), `ZodError`, `ApiError`, `executeReadiness`, `calculateVerdict`, `summarizeChecks`, and `toRunDto` (correctly distinguishing that `toRunDto` is exposed on the service object for the controller rather than called inside `create`).
  - All 10 sequential steps inside `create(...)` match exact execution order (`lines 36-125`): owner release lookup (`404`) -> idempotent replay (`200`/`202`) -> sensitive-config Zod gate (`422 SENSITIVE_CONFIGURATION_REJECTED`) -> active/expired lease handling (`409 RUN_IN_PROGRESS` or `reclaimExpired`) -> `ReleaseSnapshot` -> `createRunning` + `11000` race lookup -> `executeReadiness` -> `lockToken` guard -> `finalizeRunning` (`201`) -> fallback `runs.findById` reload (`200`/`202`).
