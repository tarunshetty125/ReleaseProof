# TC-07 — Identify Function Callers

- **Test ID:** TC-07
- **Test Objective:** Verify Code0 accurately finds all production callers (and optionally distinguishes test callers) of `executeReadiness`.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Identify every caller of `executeReadiness` in the codebase. Distinguish production runtime callers from test callers and cite exact file paths and line context.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 identifies:

- Production caller: `createRunService` -> `create(...)` inside `server/src/modules/run/run.service.ts` (line ~97), after acquiring the active running run lock and release snapshot.
- No direct callers from controllers, routes, repositories, or frontend files.
- Distinguishes whether any unit/integration tests import `executeReadiness` directly or exercise it through `run.service` / Express routes.

## Actual Code0 Response

Recorded in `docs/codezero/activity-02-run-engine.md` (line 40 & line 87):

- Identified the production caller as `createRunService(...).create` in `server/src/modules/run/run.service.ts` and noted that checked-in test expectations live in `server/tests/integration/runs.test.ts` and `readiness.verdict.test.ts`.

## Relevant Source Files

- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/run/run.service.ts`

## Independent Verification Method

Run repository-wide search (`rg "executeReadiness" ReleaseProof/`) and compare every matching file path against Code0's list of callers.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-07-callers.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Independent `grep -rn "executeReadiness"` across `client/`, `server/src/`, `packages/`, and `e2e/` confirmed `server/src/modules/run/run.service.ts` (lines 7 and 100) is the sole caller in the entire repository.
