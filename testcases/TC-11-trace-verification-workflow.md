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

1. **Release page/action:** `client/src/pages/releases/ReleaseDetailPage.tsx` renders `RunConfigurationDialog`. The dialog's **Run checks** button opens a form showing required keys and a safe JSON example.
2. **Parse and validate:** `client/src/components/runs/RunConfigurationDialog.tsx:33-55` transforms textarea text with `JSON.parse` and validates `{ configuration }` using `createRunRequestSchema.safeParse`. Invalid input stays local and makes no request.
3. **Idempotency key:** `client/src/hooks/useRunExecution.ts:19-27` ignores calls while loading, generates `crypto.randomUUID()` for a new start, or reuses its in-memory key for retry. `start` and `retry` select that behavior at lines 58-65.
4. **POST:** `client/src/api/runs.api.ts:12-22` sends `POST /releases/{releaseId}/runs` with `{ configuration }` and `Idempotency-Key`. Axios adds `/api`, cookies, JSON content type, and a 10-second timeout. `runResponseSchema` validates and unwraps `data.run`.
5. **Server boundary:** `server/src/app.ts` applies origin/request/JSON/cookie middleware; `run.routes.ts` authenticates; `run.controller.ts` validates release ID, UUID key, and strict body.
6. **Replay/active run:** `run.service.ts` loads the owner-scoped release and returns an existing same-key completed run with 200 or running run with 202. The current code also returns an unexpired same-owner/same-key active result; another active execution produces `409 RUN_IN_PROGRESS`.
7. **Snapshot/running persistence:** New configuration is checked for sensitive keys. A release snapshot is created without submitted configuration values, and `run.repository.ts` stores running status, null verdict, three pending checks, a random lock token, and a 30,000 ms lease. Unique indexes enforce idempotency and one active run per release.
8. **Checks:** `readiness.engine.ts` runs health, version, and configuration checks through `Promise.allSettled`. Health compares exact expected HTTP status; version requires HTTP 200, JSON content, a bounded string at the configured dotted field, and exact version equality; configuration records missing/empty/placeholder/invalid-type findings without values.
9. **Verdict/finalization:** `readiness.verdict.ts` returns passed only for three passed unique checks, error for pending/incomplete/duplicate/error sets, otherwise failed for a failure without errors. `finalizeRunning` atomically matches run ID, owner, running status, and lock token before saving completed status, evidence, summary, completion timestamp, and duration.
10. **DTO:** Initial finalization returns 201 regardless of verdict. `run.mapper.ts` converts timestamps to ISO strings and excludes owner/idempotency/lock/lease internals.
11. **Polling:** Back in `useRunExecution.ts:27-40`, while `result.status === "running"`, the hook performs up to `MAX_POLLS = 35` sequential GETs through `getRun(result.id)`, delaying 1,000 ms before each. Still-running output retains the run and sets `RUN_POLLING_TIMEOUT`; it does not fabricate completion.
12. **Navigation:** The dialog closes and navigates to `/runs/{id}` only for a completed result. A completed `failed` or `error` verdict still follows this navigation path. `NETWORK_ERROR` displays **Retry with same idempotency key**; the key is React state and is lost on remount.
13. **Evidence rendering:** `client/src/pages/runs/RunDetailPage.tsx` fetches the run with cancellation support and renders `VerdictSummary` plus one `CheckResultCard` per check. `VerdictSummary.tsx` shows effective verdict/status, passed/failed/error counts, timestamps, duration, and the limited-safety-scope notice. `CheckResultCard.tsx` shows codes/messages/durations, expected/actual HTTP and version values (`unavailable` when null), and configuration key/reason findings. Run metadata and copy/back actions are rendered by `RunDetailPage`.

## Relevant Source Files

- `client/src/components/runs/RunConfigurationDialog.tsx`
- `client/src/hooks/useRunExecution.ts`
- `client/src/api/runs.api.ts`
- `server/src/modules/run/run.service.ts`
- `server/src/modules/readiness/readiness.engine.ts`
- `server/src/modules/readiness/readiness.verdict.ts`
- `client/src/pages/runs/RunDetailPage.tsx`

## Independent Verification Method

1. Trace client submission, validation, UUID idempotency state, polling loop, and navigation across `RunConfigurationDialog.tsx` (`lines 20-162`), `useRunExecution.ts` (`lines 7-68`), and `runs.api.ts` (`lines 12-27`).
2. Cross-check backend check probes (`health.check.ts`, `version.check.ts`, `configuration.check.ts`), persistence/fencing (`run.service.ts`, `run.repository.ts`), and final UI evidence rendering (`RunDetailPage.tsx`, `VerdictSummary.tsx`, `CheckResultCard.tsx`).

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-11-verification-workflow.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across all 13 client and backend workflow stages:
  - `RunConfigurationDialog.tsx:33-55` parses local JSON cleanly, validates with `createRunRequestSchema.safeParse`, suppresses duplicate calls while `loading`, and navigates to `/runs/${result.id}` only when `result.status === "completed"` (covering `passed`, `failed`, and `error` verdicts identically).
  - `useRunExecution.ts:7-67` generates `crypto.randomUUID()` per `start(...)` while reusing `idempotencyKey` state strictly on explicit `retry(...)` exposed for `NETWORK_ERROR` (`RunConfigurationDialog.tsx:118-127`, noting `APP-OBS-02` key loss on unmount). While `result.status === "running"`, `useRunExecution` executes up to `MAX_POLLS = 35` sequential `1,000` ms `getRun` requests before surfacing `RUN_POLLING_TIMEOUT`.
  - Backend check semantics (`health.check.ts:62-92`, `version.check.ts:27-115`, `configuration.check.ts:19-52`), `200`/`201`/`202`/`409` status mapping, and client evidence components (`VerdictSummary.tsx`, `CheckResultCard.tsx` displaying `unavailable` when nullable actual fields are null and key/reason findings without persisted secret values) all match verbatim.
