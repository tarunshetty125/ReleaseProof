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

### `executeReadiness`

Signature from `server/src/modules/readiness/readiness.engine.ts:42-45`:

```ts
executeReadiness(input: ReadinessInput, request = requestTarget): Promise<CheckResult[]>
```

The non-exported `ReadinessInput` interface at lines 9-15 has:

- `target: ReleaseTarget`
- `expectedVersion: string`
- `requiredConfigKeys: string[]`
- `configuration: ConfigurationInput`
- `policy: TargetPolicy`

The optional `request` has the inferred `requestTarget` call shape and defaults to the real transport. The output is a `CheckResult[]` in health/version/configuration order. The TypeScript return type itself does not encode array length, although this implementation maps all three `Promise.allSettled` entries.

The discriminated result shapes come from `packages/contracts/src/run.ts:130-181`: every result has `status`, `code`, `message`, and nonnegative integer `durationMs`. Health adds `{ expectedStatus, actualStatus: number | null }`; version adds `{ field, expected, actual: string | null }`; configuration adds `{ requiredKeys, findings: { key, reason }[] }`. Rejected checks become status `error` execution-error results; fulfilled failed/error results remain unchanged. This function neither calculates the run verdict nor persists data.

### `calculateVerdict`

Signature from `server/src/modules/readiness/readiness.verdict.ts:21-28`:

```ts
calculateVerdict(checks: CheckResult[]): RunVerdict
```

`RunVerdict` is `"passed" | "failed" | "error"` (`packages/contracts/src/domain.ts:5,33`). Rules in exact evaluation order are:

1. If length is not `3`, the three required types are not all present, the type set size is not `3`, or any status is `pending`, return `error`.
2. If all three are `passed`, return `passed`.
3. If any is `error`, return `error` (including failure plus error).
4. If any is `failed`, return `failed`.
5. Any remaining/unrecognized combination falls through to `error`.

Empty arrays and arrays containing only two passed checks therefore return `error` before the vacuous `every(...)` result can matter. Duplicate health results cannot substitute for a missing version/configuration result. `summarizeChecks`, a separate function at `readiness.verdict.ts:11-19`, always sets `total: 3` and counts actual statuses into `passed`, `failed`, `error`, and `pending`.

## Relevant Source Files

- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/readiness/readiness.verdict.ts`
- `packages/contracts/src/run.ts`

## Independent Verification Method

1. Inspect `server/src/modules/readiness/readiness.engine.ts` (`lines 9-69`) and `packages/contracts/src/run.ts` (`lines 130-181`) to confirm parameter types and discriminated `CheckResult` fields.
2. Inspect `server/src/modules/readiness/readiness.verdict.ts` (`lines 1-28`) and `packages/contracts/src/domain.ts` (`lines 5, 33`) to verify complete-set detection, vacuous `every()` prevention, `pending` handling, `summarizeChecks` behavior, and priority precedence across `error`, `failed`, and `passed`.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-06-inputs-outputs.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against every cited contract and implementation file:
  - In `readiness.engine.ts:9-15`, `ReadinessInput` is indeed non-exported, takes an optional injectable `request = requestTarget` parameter, returns `Promise<CheckResult[]>` ordered `[health, version, configuration]`, and leaves verdict calculation and persistence to callers.
  - Every discriminated `CheckResult` evidence sub-object in `packages/contracts/src/run.ts:130-181` matches (`http: { expectedStatus, actualStatus }`, `version: { field, expected, actual }`, `configuration: { requiredKeys, findings }`).
  - In `readiness.verdict.ts:5-28`, `isCompleteCheckSet` requires `checks.length === 3`, all three distinct types (`"health"`, `"version"`, `"configuration"`), and `types.size === 3`, blocking both empty-array vacuous `every()` passes and duplicate-check-type spoofing. Precedence in `calculateVerdict` checks incomplete/`pending` -> all `passed` -> any `error` (so `failed` + `error` produces `"error"`) -> any `failed` -> fallback `"error"`, while `summarizeChecks` (`lines 11-19`) hardcodes `total: 3` and counts all four statuses cleanly.
