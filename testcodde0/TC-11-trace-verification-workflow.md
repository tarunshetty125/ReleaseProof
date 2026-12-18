# TC-11 — Trace a Complete Verification Workflow

- **Test ID:** TC-11
- **Test Objective:** Verify Code0 can synthesize an end-to-end user journey from UI button click through backend execution, MongoDB state transitions, polling fallback, and rendering of evidence.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Trace a complete verification workflow from the moment a user clicks "Run checks" on a release page in the React UI until final evidence renders on the verification run page. Include idempotency key creation/retry, polling on running runs, backend check execution, verdict calculation, persistence, and UI rendering.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 accurately traces:

- UI trigger in `client/src/components/runs/RunConfigurationDialog.tsx` parsing JSON and `createRunRequestSchema`, calling `start(...)` or `retry(...)` from `client/src/hooks/useRunExecution.ts`.
- `useRunExecution.ts` creates a UUID `crypto.randomUUID()` for new runs (reusing `idempotencyKey` only on explicit retry after `NETWORK_ERROR`), calls `createRun(...)` (`POST /api/releases/:releaseId/runs` with header `Idempotency-Key`), and if `status === "running"` polls `getRun(...)` every 1s up to `MAX_POLLS = 35`.
- Backend (`run.service.ts`, `run.repository.ts`, `readiness.engine.ts`, `readiness.verdict.ts`) persists `running` state with 30s lease & `lockToken`, executes health/version concurrently + config evaluation, calculates deterministic verdict, atomically finalizes once with lock token, and returns `RunDto`.
- Dialog navigates to `/runs/${result.id}`, where `RunDetailPage.tsx`, `VerdictSummary.tsx`, and `CheckResultCard.tsx` display `RunDto` evidence without stored config values.

## Actual Code0 Response

Recorded as a complete 13-step trace in `docs/codezero/activity-02-run-engine.md` (`Complete cross-file workflow`):

- End-to-end flow accurately traced: `ReleaseDetailPage` -> `RunConfigurationDialog` (`JSON.parse` + `createRunRequestSchema.safeParse`) -> `useRunExecution` (new UUID vs retry key) -> `runs.api.ts` (`POST /releases/{releaseId}/runs` + `Idempotency-Key`) -> Express auth/validation -> `run.service.ts` replay/active-run lock/snapshot -> `run.repository.ts` (`createRunning` 30s lease) -> `executeReadiness` -> `readiness.verdict.ts` -> fenced `finalizeRunning` -> `run.mapper.ts` -> `runResponseSchema` client validation -> 35x1s polling on `running` runs -> navigation to run evidence view.

## Relevant Source Files

- `client/src/components/runs/RunConfigurationDialog.tsx`
- `client/src/hooks/useRunExecution.ts`
- `client/src/api/runs.api.ts`
- `server/src/modules/run/run.service.ts`
- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/readiness/readiness.verdict.ts`
- `client/src/pages/runs/RunDetailPage.tsx`

## Independent Verification Method

Trace every step against `RunConfigurationDialog.tsx`, `useRunExecution.ts`, `runs.api.ts`, `run.service.ts`, and `RunDetailPage.tsx`.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-11-verification-workflow.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Verified step-by-step against `RunConfigurationDialog.tsx`, `useRunExecution.ts` (`MAX_POLLS = 35`), `runs.api.ts`, `run.controller.ts`, `run.service.ts`, `readiness.engine.ts`, `readiness.verdict.ts`, `run.repository.ts`, and `RunDetailPage.tsx`. Also noted Code0 observation (`useRunExecution.ts` state key clears on unmount; `run.service.ts` post-creation catch gap handled by 30s lease).
