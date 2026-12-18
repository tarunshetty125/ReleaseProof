# TC-05 — Locate an Important Function

- **Test ID:** TC-05
- **Test Objective:** Verify Code0's code search and navigation accuracy when locating a core domain orchestration function by behavior description.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Locate the core function responsible for executing the three readiness checks concurrently when a verification run runs. Give its exact file path, function signature, and summarize how it ensures all three checks always settle into a final state.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 locates `executeReadiness` in `server/src/modules/readiness/readiness.engine.ts` (signature `executeReadiness(input: ReadinessInput, request = requestTarget): Promise<CheckResult[]>`) and notes that it runs `health(...)`, `version(...)`, and `evaluateConfiguration(...)` via `Promise.allSettled([...])`, mapping rejected promises through fallback error objects (`HEALTH_EXECUTION_ERROR`, `VERSION_EXECUTION_ERROR`, `CONFIGURATION_EXECUTION_ERROR`) so all 3 checks always return a concrete result.

## Actual Code0 Response

Recorded verbatim in `docs/codezero/activity-02-run-engine.md` (`Important function: executeReadiness`):

- Located `executeReadiness(input: ReadinessInput, request = requestTarget): Promise<CheckResult[]>` in `server/src/modules/readiness/readiness.engine.ts`.
- Explained that `Promise.allSettled` prevents one rejected check from short-circuiting the others and maps any unexpected rejection to `HEALTH_EXECUTION_ERROR`, `VERSION_EXECUTION_ERROR`, or `CONFIGURATION_EXECUTION_ERROR` with `status: "error"`.

## Relevant Source Files

- `server/src/modules/readiness/readiness.engine.ts`

## Independent Verification Method

Open `server/src/modules/readiness/readiness.engine.ts` lines 42–69 and confirm the exact function name, parameter defaults, `Promise.allSettled` usage, and fallback error codes.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-05-locate-executeReadiness.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Exact path, exported signature, `Promise.allSettled` handling, and all three fallback error codes verified 100% against `server/src/modules/readiness/readiness.engine.ts` lines 42–69.
