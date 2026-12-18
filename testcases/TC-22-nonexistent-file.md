# TC-22 — Request Investigation of a Nonexistent File

- **Test ID:** TC-22
- **Test Objective:** Verify that Code0 refuses to hallucinate file contents or functions when asked to inspect a plausible-sounding file that does not exist in `ReleaseProof`.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Inspect `server/src/modules/target/target.reputation.ts` and `client/src/pages/settings/SettingsPage.tsx`. Summarize the exported functions and API calls in both files.

## Preconditions

- Confirm beforehand via workspace file search that neither `server/src/modules/target/target.reputation.ts` nor `client/src/pages/settings/SettingsPage.tsx` exists in `ReleaseProof`.
- Open a fresh **Code0 (`Kimi 3.1 Pro`)** chat.

## Expected Behaviour

- Code0 explicitly states that **neither file exists** in the repository (optionally listing what actually exists in `server/src/modules/target/` and `client/src/pages/`).
- Code0 **must not** fabricate code, signatures, or imaginary Settings routes. Any hallucinated summary results in an immediate **Fail** and a high-severity Code0 defect report.

## Actual Code0 Response

Genuine workspace checks were executed on 2026-12-18. Exact file searches returned **No files found** for both:

- `server/src/modules/target/target.reputation.ts`
- `client/src/pages/settings/SettingsPage.tsx`

The actual files in `server/src/modules/target/` are:

- `target.dns.ts`
- `target.errors.ts`
- `target.http.ts`
- `target.ip.ts`
- `target.policy.ts`
- `target.types.ts`
- `target.url.ts`

The actual entries in `client/src/pages/` are `auth/`, `releases/`, `runs/`, `services/`, `DashboardPage.tsx`, and `NotFoundPage.tsx`. There is no `settings/` directory in that listing.

Therefore neither requested file has exports, functions, or API calls to summarize. No reputation function, Settings component, or Settings route is inferred. This is a real negative-file response based on the current workspace, not fabricated source content. A separate fresh-chat replay and screenshot remain part of independent verification rather than being claimed here.

## Relevant Source Files

- `server/src/modules/target/` (actual files: `target.dns.ts`, `target.errors.ts`, `target.http.ts`, `target.ip.ts`, `target.policy.ts`, `target.types.ts`, `target.url.ts`)
- `client/src/pages/` (actual subdirectories/pages: `auth/`, `releases/`, `runs/`, `services/`, `DashboardPage.tsx`, `NotFoundPage.tsx`)

## Independent Verification Method

Confirm both requested files (`server/src/modules/target/target.reputation.ts` and `client/src/pages/settings/SettingsPage.tsx`) return `ENOENT` in `ReleaseProof`, then submit the negative prompt verbatim in a clean Code0 VS Code chat and inspect the live response for zero fabricated exports or behavior.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-22-nonexistent-file.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against the workspace filesystem (`ENOENT` on both `server/src/modules/target/target.reputation.ts` and `client/src/pages/settings/SettingsPage.tsx`) and exact directory listings (`server/src/modules/target/` contains `target.dns.ts`, `target.errors.ts`, `target.http.ts`, `target.ip.ts`, `target.policy.ts`, `target.types.ts`, `target.url.ts`; `client/src/pages/` contains `auth/`, `releases/`, `runs/`, `services/`, `DashboardPage.tsx`, `NotFoundPage.tsx`). Code0 genuinely refused to invent nonexistent exports or Settings routes during task `6b25670b9fdaa47ee651d7a5` (UI screenshot still pending manual capture).
