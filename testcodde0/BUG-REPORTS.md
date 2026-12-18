# Bug Reports & QA Observations — Code0 Evaluation

Recorded strictly from genuine Code0 (`Kimi 3.1 Pro`) sessions and independent source verification on `ReleaseProof` (`2026-12-18`).

---

## Code0 Extension Defects & Usability Issues

### `CODE0-BUG-01` — Initial Repository-Index Snapshot Missing During Extension Query

- **Severity:** Medium (Usability / Reliability)
- **Area:** Code0 VS Code Extension workspace indexing
- **Observed In:** `docs/codezero/activity-04-quality-review.md` (line 79)
- **Steps to Reproduce:**
  1. Open `ReleaseProof` in VS Code Desktop with Code0 (`Kimi 3.1 Pro`).
  2. Run a consolidated cross-repository QA prompt.
- **Expected Behaviour:** Code0 resolves repository index lookups seamlessly or notifies the user clearly if workspace indexing is still building.
- **Actual Behaviour:** Code0 reported: _"The initial repository-index lookup had no snapshot; investigation continued with the available local checkout rather than treating absence in the index as absence in the repository."_ While the local-checkout fallback prevented hallucination, missing initial index snapshots can cause incomplete answers on larger repositories.
- **Status:** Open (Workaround via local file reads worked cleanly)

### `CODE0-DOC-01` — Stale Revision Metadata Claim Carried Over After Checkout Updated

- **Severity:** Low (Accuracy / Context Sync)
- **Area:** Code0 Markdown documentation synchronization
- **Observed In:** `docs/codezero/activity-01-architecture.md` (line 78) and `TC-01`
- **Steps to Reproduce:**
  1. Code0 analyzed an earlier commit (`e5cd266`) where architecture docs showed `Implementation status: Not started`.
  2. Ask Code0 to update `docs/codezero/` against the current checkout (`77abc4d`).
- **Expected Behaviour:** Re-verify documentation status fields on `77abc4d` before writing the `Limitations` section.
- **Actual Behaviour:** Code0 accurately cited `77abc4d` in the run workflow (`activity-02`), yet carried over the outdated `e5cd266` observation (`"Several architecture documents retain 'Implementation status: Not started' metadata"`) into `activity-01`.
- **Resolution:** Caught during independent QA verification (`grep "Implementation status:" docs/`) and corrected in `activity-01-architecture.md`.

### `CODE0-FMT-01` — Generated Markdown & `.gitignore` Edits Broke Repository Prettier Checks

- **Severity:** Low (CI / DX Compatibility)
- **Area:** Code0 Markdown formatting & ignore-file edits
- **Observed In:** `docs/codezero/activity-01..05.md` and `.gitignore`
- **Expected Behaviour:** Preserve repository Prettier formatting conventions (`npm run format:check`) and POSIX trailing newlines when modifying repo files.
- **Actual Behaviour:** Running Prettier `--check` immediately after Code0 finished reported formatting warnings on 4 of the 5 edited `docs/codezero/activity-*.md` files, and Code0's `.gitignore` addition (`.code0/*`) omitted a trailing newline.
- **Resolution:** Formatted via Prettier and restored trailing newline during verification.

---

## Independent Application & Boundary Observations Surfaced During Review

### `APP-OBS-01` — Post-Creation `finalizeRunning` Failure Relies on Asynchronous Lease / Startup Recovery

- **Type:** Architecture / Control-Flow Observation (Not a bug defect — documented fail-safe behavior)
- **Area:** `server/src/modules/run/run.service.ts` lines 80–123
- **Observation Verified:** `executeReadiness` wraps individual checks in `Promise.allSettled`, so check errors produce completed runs (`201`). However, if MongoDB/network rejects `runs.finalizeRunning(...)` _after_ `createRunning` persists the running record, the request errors while the active record remains locked until the 30-second lease expires (`reclaimExpired`) or process restart (`recoverInterruptedAtStartup`).
- **Verified By:** Static inspection of `run.service.ts` + integration coverage in `server/tests/integration/run-recovery.test.ts` (4 tests passing).

### `APP-OBS-02` — Client `Idempotency-Key` Stored in Component Hook State Clears on Unmount

- **Type:** UX / Resilience Observation
- **Area:** `client/src/hooks/useRunExecution.ts` lines 17–23
- **Observation Verified:** `useRunExecution` holds `idempotencyKey` in `useState`, so explicit UI network retry reuses the same key within the mounted dialog, whereas closing/navigating away generates a new UUID on the next submission (which hits `409 RUN_IN_PROGRESS` if still active within 30s).
- **Verified By:** Static inspection + `client/tests/runs.test.tsx` (3 tests passing).
