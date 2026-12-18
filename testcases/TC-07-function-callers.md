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

A repository-wide search of TypeScript/JavaScript source found one direct production caller and no direct test caller.

### Production caller

`server/src/modules/run/run.service.ts` imports `executeReadiness` at line 7 and invokes it at lines 100-106 inside `createRunService(...).create(...)`:

```ts
const checks = await executeReadiness({
  target: snapshot.target,
  expectedVersion: snapshot.version,
  requiredConfigKeys: snapshot.requiredConfigKeys,
  configuration,
  policy,
});
```

The supplied target/version/required keys come from the persisted release snapshot, while `configuration` comes from the request and `policy` was injected into `createRunService`. The returned `checks` feed `calculateVerdict(checks)` and `summarizeChecks(checks)` at `run.service.ts:111-120`, followed by `runs.finalizeRunning`.

### Tests

No test file directly imports or calls `executeReadiness` in the current tree. `server/tests/integration/runs.test.ts` can exercise it indirectly through the run service/API, but that is not a direct caller. `server/tests/unit/readiness.verdict.test.ts` directly tests `calculateVerdict` and `summarizeChecks`, not `executeReadiness`.

The search matched only the definition in `server/src/modules/readiness/readiness.engine.ts:42`, the import at `run.service.ts:7`, and the call at `run.service.ts:100`. This conclusion concerns direct call sites; indirect API/integration execution is intentionally distinguished.

## Relevant Source Files

- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/run/run.service.ts`

## Independent Verification Method

Run a workspace-wide text search (`grep -rn "executeReadiness"` across `server/`, `client/`, and `packages/`) and inspect every match alongside `server/src/modules/run/run.service.ts` (`lines 1-125`) and readiness/run tests to verify direct vs. indirect call sites.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-07-callers.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified via workspace-wide search across `server/`, `client/`, and `packages/`:
  - Matches occurred solely at the definition in `server/src/modules/readiness/readiness.engine.ts:42`, the ES import at `server/src/modules/run/run.service.ts:7`, and the single invocation at `server/src/modules/run/run.service.ts:100-106` (plus compiled `server/dist/` build artifacts).
  - Verified that Code0 accurately reported input sourcing at the call site: `target`, `expectedVersion`, and `requiredConfigKeys` read from the immutable `ReleaseSnapshot`, `configuration` passes through from the API request, `policy` is closure-injected via `createRunService`, and the returned `checks` immediately feed `calculateVerdict`, `summarizeChecks`, and `runs.finalizeRunning`.
  - Confirmed zero direct imports of `executeReadiness` in unit or integration test files (`readiness.verdict.test.ts` targets verdict math directly, while `runs.test.ts` exercises `executeReadiness` indirectly through HTTP integration routes).
