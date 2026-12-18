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

The core function is `executeReadiness` in `server/src/modules/readiness/readiness.engine.ts:42-69`:

```ts
export async function executeReadiness(
  input: ReadinessInput,
  request = requestTarget,
): Promise<CheckResult[]>;
```

`ReadinessInput` (`readiness.engine.ts:9-15`) contains `target: ReleaseTarget`, `expectedVersion: string`, `requiredConfigKeys: string[]`, `configuration: ConfigurationInput`, and `policy: TargetPolicy`. The optional request transport defaults to `requestTarget` and is injectable.

At lines 46-54 it constructs health/version checks and passes three promises to `Promise.allSettled` in this exact order:

1. `health(input.target, input.policy)`
2. `version(input.target, input.expectedVersion, input.policy)`
3. `Promise.resolve().then(() => evaluateConfiguration(...))`

`Promise.allSettled` waits for every input promise to fulfill or reject rather than short-circuiting on rejection. The final `results.map` returns every fulfilled value unchanged. A rejected health result becomes `HEALTH_EXECUTION_ERROR`, version becomes `VERSION_EXECUTION_ERROR`, and configuration becomes `CONFIGURATION_EXECUTION_ERROR`; each fallback has `status: "error"`, `durationMs: 0`, and the appropriate nullable/empty evidence (`readiness.engine.ts:17-40,56-68`).

Health and version also catch their own operational failures and return typed results. Consequently, all three settled check operations are represented in the returned array in deterministic health/version/configuration order. This is not a claim that arbitrary invalid input or unrelated programming errors outside those promises can never throw; the fail-closed guarantee shown here applies to the three check promises and their rejection mapping.

## Relevant Source Files

- `server/src/modules/readiness/readiness.engine.ts`

## Independent Verification Method

Open `server/src/modules/readiness/readiness.engine.ts` (`lines 9-69`) and verify the interface definition, exported function signature, injectable transport default, `Promise.allSettled` invocation array, and index-mapped rejection fallback objects line by line.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-05-locate-executeReadiness.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against `server/src/modules/readiness/readiness.engine.ts:9-69`:
  - Exact line ranges and signature match (`executeReadiness(input: ReadinessInput, request = requestTarget): Promise<CheckResult[]>` at lines `42-45`), with `ReadinessInput` fields at lines `9-15`.
  - Lines `48-54` accurately wrap `health(input.target, input.policy)`, `version(input.target, input.expectedVersion, input.policy)`, and `Promise.resolve().then(() => evaluateConfiguration(input.configuration, input.requiredConfigKeys))` inside `Promise.allSettled` (preventing synchronous configuration throw bypass and avoiding fail-fast cancellation).
  - Lines `56-68` accurately map rejected array positions `0`, `1`, `2` to deterministic `status: "error"`, `durationMs: 0` fallback records using `HEALTH_EXECUTION_ERROR`, `VERSION_EXECUTION_ERROR`, and `CONFIGURATION_EXECUTION_ERROR` with exact `expectedStatus`/`field`/`expected`/`requiredKeys` context. Also accurately bounded the guarantee to promise settlement rather than invalid non-TypeScript caller inputs.
