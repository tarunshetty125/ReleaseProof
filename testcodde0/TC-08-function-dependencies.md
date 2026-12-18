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

Recorded in `docs/codezero/activity-02-run-engine.md` (`executeReadiness` + `Complete cross-file workflow`):

- Traced `createRunService(...).create` collaborators (`runs` repository, `releases` repository, target policy), `configurationInputSchema` / sensitive checks, `executeReadiness` (`createHealthCheck`, `createVersionCheck`, `evaluateConfiguration`, `requestTarget`), `readiness.verdict.ts` verdict/summary calculation, `run.repository.ts` (`createRunning`, `finalizeRunning`, `reclaimExpired`), and `run.mapper.ts` DTO serialization.

## Relevant Source Files

- `server/src/modules/run/run.service.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/target/target.http.ts`

## Independent Verification Method

Inspect `server/src/modules/run/run.service.ts` lines 1–125 and confirm every listed import, helper, and repository call exists in exact spelling.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-08-function-dependencies.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Verified all collaborator imports and invocation order against `server/src/modules/run/run.service.ts` lines 1–123 and `server/src/modules/readiness/readiness.engine.ts` lines 1–55.
