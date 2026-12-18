# TC-06 — Explain Function Inputs and Outputs

- **Test ID:** TC-06
- **Test Objective:** Verify Code0 can precisely inspect and explain parameter types, validation constraints, return shape, and failure handling of a specific function (`calculateVerdict` / `executeReadiness`).
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Inspect `executeReadiness` in `server/src/modules/readiness/readiness.engine.ts` and `calculateVerdict` in `server/src/modules/readiness/readiness.verdict.ts`. List their exact input parameters/types, possible output values/shapes, and edge-case rules (such as incomplete check arrays or pending checks).

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 accurately reports:

- `executeReadiness(input: ReadinessInput, request = requestTarget): Promise<CheckResult[]>` takes `{ target, expectedVersion, requiredConfigKeys, configuration, policy }` + injectable HTTP transport `request` and resolves to an array of 3 `CheckResult` objects (`health`, `version`, `configuration`).
- `calculateVerdict(checks: CheckResult[]): RunVerdict` returns `"passed" | "failed" | "error"`:
  - Returns `"error"` if `!isCompleteCheckSet(checks)` (length !== 3 or missing/duplicate check types among `"health"`, `"version"`, `"configuration"`) OR if any check has `status === "pending"` OR if any check has `status === "error"`.
  - Returns `"passed"` only if all 3 checks have `status === "passed"`.
  - Returns `"failed"` if complete with zero pending/error checks and at least one `"failed"`.

## Actual Code0 Response

Recorded in `docs/codezero/activity-02-run-engine.md` (`Important function: executeReadiness` & `Verdict consistency cross-check`):

- Documented `ReadinessInput` fields (target, expected version, required config keys, submitted configuration, target policy) + optional injectable `request` transport, returning 3 `CheckResult` entries (`health`, `version`, `configuration`) without computing verdicts or persisting data.
- Documented `readiness.verdict.ts`: returns `passed` only when all 3 unique check types pass; returns `error` on any `error`, `pending`, incomplete, or duplicate check set; otherwise returns `failed` (fail-closed precedence, not majority vote).

## Relevant Source Files

- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/readiness/readiness.verdict.ts`
- `packages/contracts/src/run.ts`

## Independent Verification Method

Cross-check every stated input field and verdict condition against `readiness.engine.ts` lines 9–69 and `readiness.verdict.ts` lines 1–28.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-06-inputs-outputs.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Inputs, returns, non-persistence guarantee, and exact fail-closed rules verified against `readiness.engine.ts` lines 9–69, `readiness.verdict.ts` lines 1–28, and `server/tests/unit/readiness.verdict.test.ts`.
