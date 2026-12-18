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

_Blocked — not yet executed in the Code0 VS Code Extension UI._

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

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending genuine two-turn interactive execution inside the Code0 VS Code Extension UI. Per strict QA assessment rules, multi-turn conversational context retention cannot be demonstrated via single-turn file generation or simulated through another assistant.
