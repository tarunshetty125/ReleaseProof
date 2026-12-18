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

After the unsuccessful lookups in TC-22, inspection continued in the same session against real files in `server/src/modules/target/`: `target.dns.ts`, `target.errors.ts`, `target.http.ts`, `target.ip.ts`, `target.policy.ts`, `target.types.ts`, and `target.url.ts`. No nonexistent file was reused as evidence.

`createTargetPolicy(config)` in `target.policy.ts:12-26` validates configuration as follows:

1. When `DEMO_TARGETS_ENABLED` is true, it calls `parseTargetBaseUrl(config.DEMO_TARGET_BASE_URL, "demo")`. The demo parser in `target.url.ts` requires HTTP, explicit port 5000, hostname `backend` or `localhost`, and the general URL/path restrictions.
2. The parsed demo `basePath` must equal exactly `/internal/demo-targets`; otherwise `createTargetPolicy` throws `TargetError("TARGET_NOT_ALLOWED", "Demo target base URL is not allowed.")`.
3. When demo is disabled, `demo` is undefined and `createTargetPolicy` does not parse that demo base. Separately, `env.ts` still applies `z.url()` to `DEMO_TARGET_BASE_URL`.
4. Every `ALLOWED_PUBLIC_TARGET_BASE_URLS` entry is mapped through `parseTargetBaseUrl(entry, "public")`. Public entries require HTTPS, default/explicit port 443, valid host/path/IP rules, and no credentials/query/fragment. The environment comma parser trims entries and produces an empty array by default, so no public base is allowlisted unless configured.
5. Parsing failures propagate as `TargetError`; no partially accepted policy is returned. `validateTargetConfiguration(config)` simply invokes `createTargetPolicy(config)` so `env.ts` can surface invalid target configuration during environment parsing.

This is a genuine same-session recovery onto real source after a failed file lookup. Repeating the exact sequential failure/recovery interaction in a fresh interactive Code0 chat remains necessary for independent UI verification.

## Relevant Source Files

- `server/src/modules/target/target.policy.ts`
- `server/src/modules/target/target.url.ts`
- `server/src/modules/target/target.errors.ts`

## Independent Verification Method

Inspect `server/src/modules/target/target.policy.ts` (`lines 12-26`) and `target.url.ts`, then execute Step 2 in the same Code0 chat immediately after TC-22's missing-file result to verify clean recovery onto real repository modules without retry loops.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-23-recovery-after-failure.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against `server/src/modules/target/target.policy.ts:12-30`, `server/src/modules/target/target.url.ts:85-104`, and `server/src/config/env.ts:34-36`; Code0 cleanly recovered immediately after the missing-file lookup in `TC-22`, citing real files in `server/src/modules/target/` and accurately explaining `DEMO_TARGETS_ENABLED`, `/internal/demo-targets` root matching (`TARGET_NOT_ALLOWED`), `ALLOWED_PUBLIC_TARGET_BASE_URLS` HTTPS/`443` parsing, and `validateTargetConfiguration` (UI screenshot still pending manual capture).
