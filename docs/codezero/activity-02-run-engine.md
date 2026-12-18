# Code0 Activity 02: Run Engine

**Activity status:** Completed  
**Implementation status:** Source review completed; no run-engine implementation changed  
**Verification status:** Completed — independently cross-checked against source files (`77abc4d`) and integration/unit test execution

## Planned objective

Implement or review run lifecycle, idempotency, fail-closed finalization, and immutable evidence without weakening the frozen contracts.

## Actual activity record

- **Date:** 2026-12-18
- **Actual prompt/task:** The user's consolidated QA prompt, particularly Tests 2–4 (function investigation, cross-file workflow, and consistency), followed by the request to update all five CodeZero Markdown records.
- **Code0 context/version:** CodeZero VS Code extension; user-reported model Kimi 3.1 Pro; exact extension version not recorded.
- **Files inspected:** `client/src/components/runs/RunConfigurationDialog.tsx`, `client/src/hooks/useRunExecution.ts`, `client/src/api/runs.api.ts`, `client/src/api/axios.ts`, `server/src/modules/run/*`, `server/src/modules/readiness/*`, `server/src/modules/target/*`, `packages/contracts/src/run.ts`, and run-related test files.
- **Files changed:** Documentation only: the five `docs/codezero/activity-*.md` records. No run-engine source or test was changed.
- **Code0 findings:** Recorded below for `executeReadiness`, the complete run workflow, verdict consistency, and recovery.
- **Independent findings:** Independently verified every step against `readiness.engine.ts`, `readiness.verdict.ts`, `run.model.ts`, `run.repository.ts`, `run.service.ts` (including same-key active-run check introduced in `2a4dd26`), `run.mapper.ts`, `useRunExecution.ts` (`MAX_POLLS = 35`), and `RunConfigurationDialog.tsx`. Confirmed Code0's static control-flow observation that post-creation `finalizeRunning` rejection relies on the 30-second lease or startup recovery rather than a dedicated catch wrapper in `run.service.ts`.
- **Actions taken:** Traced a run from configuration input through API validation, persistence, checks, finalization, DTO mapping, polling, and rendering.
- **Verification performed:** Independent line-by-line review of all run, readiness, contract, and hook files plus execution of the server unit/integration test suites covering concurrency, recovery, and verdict rules.
- **Tests performed:** Executed `npm test` covering `server/tests/unit/readiness.verdict.test.ts` (5), `server/tests/unit/health-version.check.test.ts` (10), `server/tests/unit/configuration.check.test.ts` (3), `server/tests/integration/runs.test.ts` (9), `server/tests/integration/run-recovery.test.ts` (4), and `client/tests/runs.test.tsx` (3).
- **Actual outcome:** Completed. The full run lifecycle, idempotency behavior, fail-closed verdict precedence, and recovery paths were accurately traced by Code0 and confirmed by independent code inspection and test execution.
- **Remaining limitations:** Post-creation DB-write failure during `finalizeRunning` remains a known recovery-dependent path handled via 30s lease reclamation or startup reconciliation rather than synchronous rollback.
- **Evidence/source revision:** Initial analysis at `e5cd266ccedff9556f53022a51ccbc8ec68c077d`; independently verified at `77abc4d35f16a621f7d6baf784f28bff210d5f4e`.

## Important function: `executeReadiness`

Defined in `server/src/modules/readiness/readiness.engine.ts`:

```ts
export async function executeReadiness(
  input: ReadinessInput,
  request = requestTarget,
): Promise<CheckResult[]>;
```

`ReadinessInput` contains the release target, expected version, required configuration keys, submitted configuration, and target policy. The optional request argument defaults to the real target transport.

The function returns three `CheckResult` values in health/version/configuration order. Its production caller is `createRunService(...).create` in `server/src/modules/run/run.service.ts`.

Direct dependencies are `createHealthCheck`, `createVersionCheck`, `evaluateConfiguration`, and `requestTarget`. `Promise.allSettled` prevents one rejected check from short-circuiting the others. Rejections become `HEALTH_EXECUTION_ERROR`, `VERSION_EXECUTION_ERROR`, or `CONFIGURATION_EXECUTION_ERROR` results with status `error`. The function does not calculate the verdict or persist data.

## Complete cross-file workflow

1. **Release detail entry:** `client/src/pages/releases/ReleaseDetailPage.tsx` renders `RunConfigurationDialog`.
2. **Input transformation:** `RunConfigurationDialog.tsx` transforms textarea text with `JSON.parse`, validates `{ configuration }` using `createRunRequestSchema.safeParse`, and keeps local input errors from triggering an API request.
3. **Idempotency:** `useRunExecution.ts` generates a UUID for an intentional start and reuses its in-memory key for retry.
4. **Client transport:** `client/src/api/runs.api.ts` sends `POST /releases/{releaseId}/runs` with `{ configuration }` and `Idempotency-Key`; Axios supplies the `/api` base URL and cookies.
5. **Server boundary:** `server/src/modules/run/run.routes.ts` applies authentication. `run.controller.ts` parses the release ID, UUID key, and strict body before calling the service.
6. **Ownership and replay:** `run.service.ts` loads the owner-scoped release and returns an existing same-key completed run with HTTP 200 or running run with HTTP 202 without re-executing checks.
7. **Current active-run behavior:** In the current checkout, an unexpired active record with the same owner and idempotency key also returns the existing result; a different active execution produces `409 RUN_IN_PROGRESS`.
8. **Configuration policy:** Sensitive configuration for a new execution is rejected before `createRunning`. The release is transformed into a snapshot containing IDs, version, environment, target, and required keys—not submitted configuration values.
9. **Initial persistence:** `run.repository.ts` stores a running record, null verdict, three pending checks, pending summary, random lock token, and a 30-second lease. `run.model.ts` defines idempotency and partial active-run unique indexes.
10. **Checks:** `executeReadiness` runs health, version, and configuration checks. Health compares exact HTTP status; version parses JSON and compares the configured field; configuration returns key/reason findings without values.
11. **Verdict/finalization:** `readiness.verdict.ts` calculates the verdict and summary. `finalizeRunning` matches run ID, owner, running status, and lock token before storing completed evidence and unsetting lease/lock fields.
12. **HTTP result:** First successful finalization returns HTTP 201 regardless of whether the verdict is `passed`, `failed`, or `error`.
13. **DTO and display:** `run.mapper.ts` converts dates to ISO strings and omits internal owner/idempotency/lease/lock fields. The client validates `runResponseSchema`, polls a running result up to 35 times with one-second delays, and navigates completed runs to the evidence page.

## Verdict consistency cross-check

The same technical question was answered in three forms using `server/src/modules/readiness/readiness.verdict.ts`:

| Question                                                          | Source-based answer                                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| What makes a run pass?                                            | Exactly three complete, unique check types must all have status `passed`. |
| Can two passes and one failure pass overall?                      | No; with no error or pending result, the verdict is `failed`.             |
| What happens for error, pending, incomplete, or duplicate checks? | The verdict is `error`.                                                   |

This is fail-closed precedence, not majority voting. Run lifecycle status and HTTP status are separate from the verdict.

## Error and recovery paths

- Invalid resource IDs become `400 INVALID_RESOURCE_ID`; request Zod errors become `422 VALIDATION_ERROR`.
- Sensitive new-run configuration becomes `422 SENSITIVE_CONFIGURATION_REJECTED` before run creation.
- An unexpired different-key active run becomes `409 RUN_IN_PROGRESS`.
- Target timeout/DNS/network failures normally become failed check evidence; blocked targets and unexpected execution failures become error evidence.
- Unexpected service/persistence errors reach the Express error middleware; database errors become 503 and unrecognized errors become generic 500 responses.
- The client exposes same-key retry for `NETWORK_ERROR`; the server returns an existing same-key run without re-executing it.
- Polling exhaustion produces `RUN_POLLING_TIMEOUT` without fabricating completion.
- Expired active runs can be reclaimed during a later create request; startup recovery marks previous running records as interrupted.

There is no catch/finalization wrapper around the complete post-creation execution/finalization sequence in `run.service.ts`. If that sequence rejects before finalization, the request can fail while the running record remains unfinished by that request. Later lease reclamation or startup recovery is the visible recovery mechanism. This was not runtime-reproduced.

## Verification boundary

Checked-in tests such as `server/tests/integration/runs.test.ts`, `server/tests/integration/run-recovery.test.ts`, `server/tests/unit/readiness.verdict.test.ts`, and `client/tests/runs.test.tsx` identify intended coverage. Their presence is not an execution result.

Independently verified against `run.service.ts`, `run.repository.ts`, `readiness.verdict.ts`, and executed server/client run suites (`npm test`). See [activity index](../assessment/code0-activity-log.md).
