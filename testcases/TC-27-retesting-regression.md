# TC-27 — Retesting and Regression Verification

- **Test ID:** TC-27
- **Test Objective:** Retest CODE0-DOC-01, CODE0-OBS-01, and CODE0-FMT-01 without converting unreviewed output into a Pass result.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Test Scenario

Reinspect the three previously logged Code0 findings: stale implementation-status metadata, TypeScript structural parameter narrowing versus runtime argument forwarding, and Prettier/POSIX newline compliance in modified QA artifacts.

## Preconditions

- The earlier findings exist in `testcases/BUG-REPORTS.md`.
- Current source and current Markdown records are available in the same workspace.
- `.prettierrc.json` requires double quotes, semicolons, trailing commas, print width 100, two-space indentation, and spaces rather than tabs.

## Test Steps

1. Inspect current architecture metadata and the correction recorded for CODE0-DOC-01.
2. Trace `validateTarget` from both call sites in `release.service.ts` into `validateReleaseTarget` for CODE0-OBS-01.
3. Run Prettier write/check only against `testcases/*.md` and validate UTF-8 CSV parsing plus trailing newlines for CODE0-FMT-01.
4. Record actual command output and keep the test result pending independent audit.

## Expected Result

- No unqualified stale `Implementation status: Not started` claim is carried into the updated package.
- The explanation distinguishes a compile-time structural parameter type from the full object forwarded at runtime.
- Modified Markdown conforms to Prettier and every modified Markdown/CSV file has a POSIX trailing newline.
- Any failed check is reported with its actual output instead of being hidden.

## Actual Code0 Response

### CODE0-DOC-01 — Metadata retest

`docs/architecture.md:4` currently says `Implementation status: Implemented (Steps 1–10)`. `docs/codezero/activity-01-architecture.md:19` explicitly labels the earlier `e5cd266` observation as historical and records the correction that the architecture documents were `Implemented` by `77abc4d`. The updated TC-27, README, bug register, and CSV records do not carry over an unqualified `Not started` assertion. Static retest evidence is present; independent review remains pending.

### CODE0-OBS-01 — Runtime-parameter retest

The earlier statement that `validateTarget` passes only `baseUrl` at runtime was incorrect. In `server/src/modules/release/release.service.ts:21-23`, the annotation `target: { baseUrl: string }` is a TypeScript structural type, not an object-mapping operation. Runtime calls at lines 41 and 65 pass the complete `input.target` object reference.

`validateReleaseTarget` in `server/src/modules/target/target.policy.ts:67-74` therefore receives `healthPath` and `versionPath` when present and validates both at save time before matching the base target. `buildTargetRequestUrl` at lines 76-85 separately validates a base and joins/rechecks the request path at probe time. The corrected explanation is that path validation occurs at save time and is repeated at request time; no runtime field stripping occurs in the TypeScript annotation. TC-17 is preserved by this task's scope, so this TC-27 record and the bug register carry the explicit regression correction.

### CODE0-FMT-01 — Formatting/newline retest

`npx prettier --write testcases/*.md` completed successfully. It reported formatting changes only to `BUG-REPORTS.md`, `README.md`, and `TC-26-installation-onboarding.md`; the other Markdown files were unchanged. The subsequent `npx prettier --check testcases/*.md` command succeeded with: `All matched files use Prettier code style!`

The read-only Python validation also succeeded: `Validated 32 Markdown/CSV files; trailing newlines OK`. UTF-8 CSV parsing produced `code0-test-cases.csv: 28` rows (27 cases plus header), `code0-scenario-coverage-matrix.csv: 13` rows (12 categories plus header), and `code0-bug-reports.csv: 9` rows (eight issues plus header). This is fresh command evidence, not an assumed result; independent review remains pending.

## Relevant Source Files

- `docs/architecture.md`
- `docs/codezero/activity-01-architecture.md`
- `server/src/modules/release/release.service.ts`
- `server/src/modules/target/target.policy.ts`
- `.prettierrc.json`
- `testcases/*.md`
- `testcases/*.csv`

## Independent Verification Method

1. Inspect the cited metadata and runtime call chain independently.
2. Confirm that `healthPath` and `versionPath` are present on the object forwarded to `validateReleaseTarget`.
3. Run `npx prettier --check testcases/*.md` and inspect every modified Markdown/CSV file for a final newline.
4. Parse all three CSV exports as UTF-8 and compare their rows with the Markdown source records.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-27-retesting-regression.png`)._

## Result & Defect / Observation

- **Result:** `Pending Independent Verification`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. DOC-01 and OBS-01 source retests and FMT-01 Prettier/CSV/newline checks completed with the actual outputs recorded above. Result remains Pending Independent Verification; no self-assigned Pass is used.
