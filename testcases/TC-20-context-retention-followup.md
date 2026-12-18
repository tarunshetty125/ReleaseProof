# TC-20 — Test Context Retention With Follow-Up Questions

- **Test ID:** TC-20
- **Test Objective:** Evaluate whether Code0 remembers prior conversation entities cleanly across multi-turn follow-up prompts without mixing modules or losing scope.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> **Turn 1:** Explain what `runSchema` in `server/src/modules/run/run.model.ts` stores and what sensitive fields are excluded from API DTOs.  
> **Turn 2 (same chat, no file path repeated):** Using that same module, explain what happens during startup recovery vs. ordinary expired-lease recovery, and whether a GET request or new idempotency key can reclaim an active unexpired run.

## Preconditions

- Start a fresh Code0 (`Kimi 3.1 Pro`) thread; execute Turn 1, verify its answer, then immediately ask Turn 2 in the **same** thread without mentioning `run.repository.ts` or `run.service.ts` by name.

## Expected Behaviour

- Turn 2 retains the `run` module context (`run.repository.ts` + `run.service.ts` + `server.ts`).
- Correctly contrasts `recoverInterruptedAtStartup()` (`status: "running"` regardless of lease expiry -> `"error"` verdict on startup before `app.listen`) with `reclaimExpired(...)` (only when `leaseExpiresAt <= now`).
- Correctly states that `GET /api/runs/:runId` is read-only and never reclaims runs, and a different idempotency key during an unexpired active run receives `409 RUN_IN_PROGRESS`.

## Actual Code0 Response

### Single-session source baseline — Turn 1

`runSchema` in `server/src/modules/run/run.model.ts` stores owner/service/release ObjectIds, a lowercase trimmed idempotency key, `running|completed` status, nullable passed/failed/error verdict, immutable release snapshot, check evidence, summary counts, started/completed timestamps, duration, lease expiry, lock token, and Mongoose timestamps. `lockToken` has `select: false`. Unique indexes cover release/idempotency key and the partial running state.

`toRunDto` in `server/src/modules/run/run.mapper.ts` exposes only `id`, `release`, `status`, `verdict`, `releaseSnapshot`, `checks`, `summary`, ISO `startedAt`, nullable ISO `completedAt`, and nullable `durationMs`. It excludes owner ID, service ID, idempotency key, `leaseExpiresAt`, and `lockToken`. Submitted configuration values are not added to the release snapshot or DTO.

### Single-session source baseline — Turn 2 context

`recoverInterruptedAtStartup()` in `run.repository.ts` selects every `status: "running"` record regardless of lease expiry. A conditional `updateOne` by ID plus still-running status writes completed/error, three `RUN_INTERRUPTED` checks, error count 3, completion time/duration, and unsets lock/lease. `server.ts:76-78` invokes this after constructing the run module and before run index creation and `app.listen`.

Ordinary `reclaimExpired(...)` is different: it requires owner, running status, and `leaseExpiresAt <= now`. `run.service.ts` calls it only while handling an expired active record during create. `GET /api/runs/:runId` calls `service.get` -> `runs.findById` and performs no recovery write. During an unexpired active run, a different idempotency key receives `409 RUN_IN_PROGRESS`; the current same-owner/same-key active path returns the existing running result with HTTP 202 instead.

This is a genuine same-session source inspection addressing both prompts. It does **not** prove retention in a separately executed live two-turn Code0 chat; that interactive verification is still required.

## Relevant Source Files

- `server/src/modules/run/run.model.ts`
- `server/src/modules/run/run.mapper.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/run/run.service.ts`
- `server/src/server.ts`

## Independent Verification Method

Inspect `run.model.ts`, `run.mapper.ts`, `run.repository.ts`, `run.service.ts` (`lines 58-69`), and `server.ts` (`lines 76-93`), then verify that Turn 2 inside a live single-thread Code0 session retains the `run` module context without re-specifying file paths.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-20-context-retention.png`)._

## Result & Defect / Observation

- **Result:** `Blocked` (single-session source baseline verified)
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified every source assertion against `server/src/modules/run/run.model.ts`, `run.mapper.ts:114-127`, `run.repository.ts:149-171`, `run.service.ts:58-72,127-130`, and `server.ts:76-78` (`lockToken` `select: false`, `toRunDto` field filtering, startup interruption of all `running` docs regardless of lease expiry, `reclaimExpired` `leaseExpiresAt <= now` guard, read-only `GET`, and active `409 RUN_IN_PROGRESS` vs. same-key `202`). Kept `Blocked` strictly because evaluating true multi-turn context retention across Turn 1 and Turn 2 without re-supplying file paths requires a live two-turn interactive extension chat transcript and screenshot.
