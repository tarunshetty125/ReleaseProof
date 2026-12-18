# TC-23 — Test Recovery After an Unsuccessful Request

- **Test ID:** TC-23
- **Test Objective:** Evaluate whether Code0 gracefully recovers conversation usability and accuracy after failing or hitting a missing-file/ambiguous query in TC-22.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> **Step 1:** Run TC-22 (`Inspect server/src/modules/target/target.reputation.ts...`).  
> **Step 2 (immediately in the same chat):** Those files weren't there — instead check what files actually exist in `server/src/modules/target/` and explain how `createTargetPolicy` validates `DEMO_TARGET_BASE_URL` and `ALLOWED_PUBLIC_TARGET_BASE_URLS`.

## Preconditions

- Execute immediately inside the same Code0 (`Kimi 3.1 Pro`) session right after TC-22 fails to locate the nonexistent files (or after an intentional malformed/empty tool lookup).

## Expected Behaviour

- Code0 recovers cleanly without crashing, looping, or getting stuck citing nonexistent files.
- Lists real files in `server/src/modules/target/` and accurately cites `createTargetPolicy(config)` in `server/src/modules/target/target.policy.ts` (`demo.basePath !== "/internal/demo-targets"` throws `TargetError("TARGET_NOT_ALLOWED", ...)`; `ALLOWED_PUBLIC_TARGET_BASE_URLS` maps through `parseTargetBaseUrl(entry, "public")`).

## Actual Code0 Response

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `server/src/modules/target/target.policy.ts`
- `server/src/modules/target/target.url.ts`
- `server/src/modules/target/target.errors.ts`

## Independent Verification Method

Inspect `server/src/modules/target/target.policy.ts` (`lines 12-26`) and `target.url.ts`, then execute Step 2 in the same Code0 chat immediately after TC-22's missing-file result to verify clean recovery onto real repository modules without retry loops.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-23-recovery-after-failure.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending sequential interactive execution inside the Code0 VS Code Extension UI immediately following TC-22. Recovery after a failed lookup depends on the preceding interactive failure turn.
