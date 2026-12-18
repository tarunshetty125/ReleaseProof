# Bug Reports & QA Observations — Code0 Evaluation

Recorded strictly from genuine Code0 (`Kimi 3.1 Pro`) extension sessions and independent source verification against `ReleaseProof` (`2026-12-18`). Extension defects are clearly separated from verified application boundary observations so reviewers can trace exactly which issues belong to Code0 tooling versus expected backend/frontend system trade-offs.

---

## Code0 Extension Defects & Precision Observations

### `CODE0-BUG-01` — Initial Repository-Index Snapshot Missing During Extension Query

- **Severity:** Medium (Usability / Indexing Reliability)
- **Area:** Code0 VS Code Extension workspace semantic index
- **Observed In:** `docs/codezero/activity-04-quality-review.md` (`line 79`)
- **Steps to Reproduce:**
  1. Open `/Users/tarunshetty/Desktop/parakeetai/ReleaseProof` in VS Code Desktop with Code0 (`Kimi 3.1 Pro`).
  2. Submit a broad cross-repository QA and security audit prompt right after workspace load.
- **Expected Behaviour:** Code0 resolves semantic repository index lookups cleanly or surfaces an explicit indexing progress indicator when the workspace snapshot is still warming up.
- **Actual Behaviour:** Code0 surfaced: _"The initial repository-index lookup had no snapshot; investigation continued with the available local checkout rather than treating absence in the index as absence in the repository."_
- **QA Impact:** The fallback to direct local file inspection prevented false "not found" hallucinations in `ReleaseProof` (which is positive defensive behavior), but missing initial snapshots increase turn latency and could cause incomplete cross-file recall on larger monorepos if fallback reads are throttled.
- **Status:** Open (Workaround via local file inspection verified effective).

### `CODE0-DOC-01` — Stale Revision Metadata Claim Carried Over After Checkout Updated

- **Severity:** Low (Accuracy / Context Synchronization)
- **Area:** Code0 Markdown documentation synchronization (`TC-01`)
- **Observed In:** `docs/codezero/activity-01-architecture.md` (`line 78`) and [TC-01](./TC-01-repository-architecture.md)
- **Steps to Reproduce:**
  1. Inspect an earlier repository snapshot (`e5cd266`) where architecture Markdown documents still carried `Implementation status: Not started` headers.
  2. Update checkout to `77abc4d` and ask Code0 to update `docs/codezero/` against current code and docs.
- **Expected Behaviour:** Re-read documentation headers on `77abc4d` rather than reusing stale status text from prior conversation memory.
- **Actual Behaviour:** While Code0 accurately cited implemented `77abc4d` modules in `activity-02-run-engine.md`, it carried over an outdated `e5cd266` observation (`"Several architecture documents retain 'Implementation status: Not started' metadata"`) into `activity-01-architecture.md`.
- **QA Impact & Resolution:** Demonstrates why independent source verification is mandatory even when AI output appears well-cited. Caught during QA grep audit (`Implementation status:`) and corrected in `docs/codezero/activity-01-architecture.md`.

### `CODE0-FMT-01` — Generated Markdown & `.gitignore` Edits Failed Repository Prettier Checks

- **Severity:** Low (CI / Developer Experience)
- **Area:** Automated formatting & POSIX newline hygiene
- **Observed In:** `docs/codezero/activity-01..05.md`, `testcases/TC-*.md`, and `.gitignore`
- **Steps to Reproduce:**
  1. Allow Code0 to generate or update Markdown documentation and `.gitignore` (`.code0/*`).
  2. Run `npm run format:check` (`prettier --check .`) immediately afterward.
- **Expected Behaviour:** Edits preserve workspace Prettier rules (`.prettierrc.json`) and end files with a trailing newline so CI formatting gates do not break.
- **Actual Behaviour:** Prettier checks failed on multiple Markdown files generated/edited by Code0 (including `activity-*.md` tables/spacing and `TC-05`/`09`/`14`/`15`/`24`/`25`), and appending `.code0/*` to `.gitignore` omitted a trailing newline.
- **QA Impact & Resolution:** Formatting and trailing newlines were repaired via Prettier and re-verified (`npm run format:check` green).

### `CODE0-OBS-01` — TypeScript Parameter Narrowing Misread as Runtime Argument Filtering

- **Severity:** Low (Static Analysis Precision Nuance)
- **Area:** Save-time target path validation (`TC-17`)
- **Observed In:** [TC-17](./TC-17-ssrf-protections.md) citing `server/src/modules/release/release.service.ts` (`lines 21-29, 41, 65`) and `server/src/modules/target/target.policy.ts` (`lines 67-85`)
- **Steps to Reproduce:**
  1. Ask Code0 to distinguish save-time vs. request-time SSRF validations across `server/src/modules/target/` and `release.service.ts`.
- **Expected Behaviour:** Distinguish between a TypeScript structural parameter annotation (`target: { baseUrl: string }`) and what object reference is actually passed at runtime.
- **Actual Behaviour:** Code0 wrote: _"Its local `validateTarget` passes only `baseUrl`, so save-time target-policy validation is the base URL/scenario-root check; request-path policy is rechecked when a probe URL is built."_ Inspecting the runtime calls at `release.service.ts:41` (`validateTarget(input.target, targetPolicy)`) and `line 65` confirms the complete `input.target` object reaches `validateReleaseTarget` (`target.policy.ts:67-74`), where `healthPath` and `versionPath` **are** validated at save time (`422 TARGET_NOT_ALLOWED`). (`buildTargetRequestUrl` at `target.policy.ts:81` is the caller that explicitly passes `{ baseUrl }`.)
- **QA Impact:** Documented as a subtle static-type vs. runtime nuance; all security protections (`healthPath`/`versionPath` validation at both save time and probe time) operate strictly as designed.

---

## Independent Application Boundary Observations Surfaced During Audit

### `APP-OBS-01` — Post-Creation `finalizeRunning` Failure Relies on Lease Expiration or Startup Recovery

- **Type:** Documented Architecture / Fail-Safe Behavior (No Defect)
- **Area:** `server/src/modules/run/run.service.ts` (`lines 80-125`) and `server/src/modules/run/run.repository.ts` (`lines 10, 129-171`)
- **Observation Verified:** Individual readiness probe failures settle cleanly through `Promise.allSettled` (`readiness.engine.ts:48-68`), producing completed runs with HTTP `201`. If a transient database/network failure rejects `runs.finalizeRunning(...)` _after_ `createRunning` persists the `running` record, the request fails rather than hanging, while the release stays safely fenced under its lock token until the 30-second lease expires (`reclaimExpired` on `leaseExpiresAt <= now`) or process restart runs `recoverInterruptedAtStartup()` before listening (`server.ts:77-78`).
- **Verified By:** Direct static source inspection of `run.service.ts` and `run.repository.ts` (companion integration test suite defined in `server/tests/integration/run-recovery.test.ts`).

### `APP-OBS-02` — Client `Idempotency-Key` Stored in Hook State Clears on Dialog / Route Unmount

- **Type:** UX / Resilience Boundary Observation (No Defect)
- **Area:** `client/src/hooks/useRunExecution.ts` (`lines 17-27, 58-65`) and `client/src/components/runs/RunConfigurationDialog.tsx` (`lines 47-55, 118-127`)
- **Observation Verified:** `useRunExecution` holds `idempotencyKey` in local React component state (`useState`), generating a fresh UUID on `start(...)` and reusing that same key on `retry(...)` when the dialog remains mounted after `NETWORK_ERROR`. Closing the modal or navigating away clears component state, so a subsequent run submission sends a new UUID (receiving `409 RUN_IN_PROGRESS` cleanly if the original 30-second execution lease is still active).
- **Verified By:** Direct static source inspection of `useRunExecution.ts` and `RunConfigurationDialog.tsx` (companion component test suite defined in `client/tests/runs.test.tsx`).
