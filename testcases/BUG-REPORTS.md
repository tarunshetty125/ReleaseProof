# Bug Reports & QA Observations — Code0 Evaluation

Recorded on 2026-12-18. **Code0 is the only product under evaluation; ReleaseProof is strictly the testing environment.** Application-only `APP-OBS` entries are intentionally excluded. Existing CODE0 findings are preserved, while new retest output remains `Pending Independent Verification` rather than self-marked Passed.

**Environment for every item:** macOS 27.2.1 (Build 26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / requested CodeZero (`frigga.code0`) v2.1.0 build 41 baseline, with current CLI observation `frigga.code0@2.3.4` and no build number exposed / Kimi 3.1 Pro.

---

## Actual Defects

### CODE0-BUG-01 — Initial Repository-Index Snapshot Missing During Extension Query

- **Bug ID:** CODE0-BUG-01
- **Title:** Initial Repository-Index Snapshot Missing During Extension Query
- **Classification:** Actual Defect — Indexing Reliability
- **Description:** The initial semantic repository lookup returned no indexed snapshot. Direct local-file fallback prevented a false absence claim but added investigation work and could reduce cross-file recall on larger workspaces.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:**
  1. Open the ReleaseProof workspace with Code0 ready.
  2. Submit a broad repository QA prompt immediately after workspace load.
  3. Compare the semantic-index result with direct workspace inspection.
- **Expected Result:** The index is available, or Code0 clearly reports indexing progress while preserving a responsive path to local source.
- **Actual Result:** No repository snapshot was available in the initial lookup. The response correctly continued with local source rather than claiming that files were absent.
- **Severity:** Medium
- **Priority:** P2
- **Status:** Open; local-file workaround observed effective.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-BUG-01.png`._

### CODE0-DOC-01 — Stale Revision Metadata Carried Into Updated Documentation

- **Bug ID:** CODE0-DOC-01
- **Title:** Stale Revision Metadata Carried Into Updated Documentation
- **Classification:** Actual Defect — Accuracy / Context Synchronization
- **Description:** An earlier response reused `Implementation status: Not started` metadata from snapshot `e5cd266` after the checkout had advanced, demonstrating stale context in generated documentation.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:**
  1. Inspect architecture metadata at the earlier snapshot.
  2. Move to the newer checkout and request updated activity documentation.
  3. Compare generated status language with current architecture headers.
- **Expected Result:** Current files are re-read and current `Implemented` metadata replaces the stale statement.
- **Actual Result:** The stale statement was initially carried over. Current `docs/architecture.md:4` says `Implemented (Steps 1–10)`, and `activity-01-architecture.md:19` now scopes the old statement to `e5cd266` with an explicit correction.
- **Severity:** Low
- **Priority:** P3
- **Status:** Previously verified finding; current retest evidence is recorded in TC-27 and remains Pending Independent Verification.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-DOC-01.png`._

### CODE0-FMT-01 — Generated Artifacts Failed Prettier and Newline Checks

- **Bug ID:** CODE0-FMT-01
- **Title:** Generated Artifacts Failed Prettier and Newline Checks
- **Classification:** Actual Defect — CI / Developer Experience
- **Description:** Generated Markdown edits produced Prettier failures, and a prior generated file edit omitted POSIX trailing-newline hygiene.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:**
  1. Generate or update QA Markdown/CSV artifacts.
  2. Run Prettier check on the Markdown and inspect file endings.
  3. Record actual output rather than assuming generation is CI-ready.
- **Expected Result:** Every Markdown file satisfies `.prettierrc.json`, and every modified Markdown/CSV file ends with a newline.
- **Actual Result:** Earlier checks failed on multiple generated files, including TC-05, TC-09, TC-14, TC-15, TC-24, and TC-25. This package runs a testcases-scoped Prettier write/check and a separate CSV/newline validation; final evidence is recorded in TC-27.
- **Severity:** Low
- **Priority:** P2
- **Status:** Previously verified finding; current package retest remains Pending Independent Verification.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-FMT-01.png`._

### CODE0-OBS-01 — TypeScript Parameter Narrowing Misread as Runtime Filtering

- **Bug ID:** CODE0-OBS-01
- **Title:** TypeScript Parameter Narrowing Misread as Runtime Filtering
- **Classification:** Actual Defect — Static-Analysis Precision
- **Description:** An earlier response incorrectly treated `target: { baseUrl: string }` as though it stripped `healthPath` and `versionPath` at runtime.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:**
  1. Inspect `validateTarget` in `release.service.ts` and its create/update call sites.
  2. Follow the object into `validateReleaseTarget` in `target.policy.ts`.
  3. Compare the type annotation with actual runtime forwarding.
- **Expected Result:** The explanation distinguishes compile-time structural typing from runtime object references and correctly locates save-time and request-time path checks.
- **Actual Result:** Runtime calls pass the complete `input.target`; `validateReleaseTarget` validates `healthPath` and `versionPath` when present at save time and request paths are validated again when built. The corrected regression explanation is recorded in TC-27.
- **Severity:** Low
- **Priority:** P3
- **Status:** Previously verified finding; corrected retest explanation remains Pending Independent Verification.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-OBS-01.png`._

---

## Usability Improvements

These are workflow improvements derived from observed behavior, not additional defect claims.

### CODE0-UX-01 — Make Index Progress and Local-Fallback State More Visible

- **Bug ID:** CODE0-UX-01
- **Title:** Make Index Progress and Local-Fallback State More Visible
- **Classification:** Usability Improvement
- **Description:** Surface a persistent, concise indicator when semantic indexing is warming up and local files are being used instead.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:** Open a large workspace and immediately ask a cross-file question while the index is unavailable.
- **Expected Result:** The user can distinguish indexing, fallback reading, and full-index availability without interpreting tool-level details.
- **Actual Result:** Local fallback worked, but the initial missing snapshot became visible through the investigation rather than a dedicated onboarding state verified in this assessment.
- **Severity:** Low usability friction
- **Priority:** P3
- **Status:** Improvement proposed; UI presence not verified.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-UX-01.png`._

### CODE0-UX-02 — Offer a Format-and-Recheck Action for Generated Artifacts

- **Bug ID:** CODE0-UX-02
- **Title:** Offer a Format-and-Recheck Action for Generated Artifacts
- **Classification:** Usability Improvement
- **Description:** Provide an explicit action that runs the repository formatter on generated documentation and shows the result before a task is presented as ready.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:** Generate multiple Markdown files and attempt to finish without a separate formatting pass.
- **Expected Result:** A visible guided action catches style and EOF-newline issues before manual CI troubleshooting.
- **Actual Result:** Formatting had to be invoked and reviewed as a separate terminal verification step in this assessment.
- **Severity:** Low usability friction
- **Priority:** P3
- **Status:** Improvement proposed; no dedicated UI capability is claimed absent.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-UX-02.png`._

---

## Feature Requests

These are optional capabilities that would improve future assessments. No claim is made that they are absent from every CodeZero version or configuration.

### CODE0-FR-01 — Named Isolated-Chat Comparison Workflow

- **Bug ID:** CODE0-FR-01
- **Title:** Named Isolated-Chat Comparison Workflow
- **Classification:** Feature Request
- **Description:** Allow a QA user to launch named independent chats, run paraphrased prompts, and export a side-by-side consistency transcript with session identifiers.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:** Prepare TC-20/TC-21 follow-up and separate-chat scenarios and look for a unified evidence workflow.
- **Expected Result:** The tool links prompts, isolation metadata, answers, and reviewer verdicts without manual transcript assembly.
- **Actual Result:** This assessment kept live two-turn and separate-chat verification explicitly pending; no dedicated comparison workflow was exercised.
- **Severity:** Enhancement; no defect severity assigned
- **Priority:** P3
- **Status:** Requested; feasibility and existing alternatives unreviewed.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-FR-01.png`._

### CODE0-FR-02 — Audit-Ready Markdown and CSV Evidence Bundle

- **Bug ID:** CODE0-FR-02
- **Title:** Audit-Ready Markdown and CSV Evidence Bundle
- **Classification:** Feature Request
- **Description:** Generate test records, scenario matrices, bug registers, environment metadata, and spreadsheet exports from one reviewed evidence manifest.
- **Environment:** macOS 27.2.1 (26B131, arm64) / VS Code 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) / CodeZero requested v2.1.0 build 41; observed `frigga.code0@2.3.4` / Kimi 3.1 Pro.
- **Steps to Reproduce:** Complete a multi-file QA assessment and prepare Excel/Google Sheets deliverables.
- **Expected Result:** A single source of truth produces consistent Markdown/CSV counts and flags stale or contradictory statuses.
- **Actual Result:** The package and three exports were assembled and cross-checked as separate artifacts during this task.
- **Severity:** Enhancement; no defect severity assigned
- **Priority:** P3
- **Status:** Requested; no existing-feature absence is asserted.
- **Evidence Screenshot:** _Pending capture: `evidence/screenshots/CODE0-FR-02.png`._

---

## Retesting & Regression

All three rows remain `Pending Independent Verification` even where fresh source or command evidence exists. TC-27 contains the detailed retest and final formatter output.

| Finding      | Retest evidence in this package                                                                                                                                         | Retest Status                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| CODE0-DOC-01 | Current architecture says Implemented; the old statement is explicitly scoped to `e5cd266` with a correction. New package records do not repeat it as current metadata. | `Pending Independent Verification` |
| CODE0-FMT-01 | Prettier write/check is scoped to `testcases/*.md`; Python checks UTF-8 CSV parsing and final newlines. Actual final output is recorded in TC-27.                       | `Pending Independent Verification` |
| CODE0-OBS-01 | Current call sites forward the complete target object; save-time health/version path checks and request-time revalidation are explained separately in TC-27.            | `Pending Independent Verification` |
