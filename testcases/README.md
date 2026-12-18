# Code0 VS Code Extension QA Test Suite (`testcases`)

- **Product Under Test:** Code0 / CodeZero VS Code Extension (`frigga.code0`)
- **AI Model Displayed:** Kimi 3.1 Pro
- **Public Test Repository:** <https://github.com/tarunshetty125/ReleaseProof>
- **Evaluation Scope:** Only Code0 is under evaluation. ReleaseProof is strictly the testing environment and is not the product under QA.

---

## Environment & Setup Report

| Component        | Requested assessment baseline                        | Genuine workspace/terminal observation on 2026-12-18                                                                                                                              |
| ---------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operating system | macOS 27.2.1 (Build 26B131, arm64)                   | `sw_vers`: macOS 27.2.1, Build 26B131; `uname -m`: arm64                                                                                                                          |
| VS Code          | 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) | `code --version` matched version, commit, and arm64                                                                                                                               |
| Extension        | CodeZero AI IDE (`frigga.code0`) v2.1.0 build 41     | `code --list-extensions --show-versions` reported active `frigga.code0@2.3.4` (`package.json` `"build": 52`, commit `9cb6095`); cached `v2.1.0` (`build 41`) also present on disk |
| Model            | Kimi 3.1 Pro                                         | Model displayed/reported for this assessment                                                                                                                                      |
| Repository       | <https://github.com/tarunshetty125/ReleaseProof>     | Local workspace `/Users/tarunshetty/Desktop/parakeetai/ReleaseProof` was readable                                                                                                 |
| Task tracking    | `.code0/tasks/` tracking presence                    | Three task Markdown files observed; see [TC-26](./TC-26-installation-onboarding.md)                                                                                               |

**Version caveat:** Both `frigga.code0-2.1.0` (`build 41`) and auto-updated `frigga.code0-2.3.4` (`build 52`) exist under `~/.vscode/extensions/`, with VS Code CLI reporting active `frigga.code0@2.3.4`. ReleaseProof source, tests, deployment files, and application-only observations are environment inputs only; they are not treated as Code0 defects.

---

## Executive Overview & Evaluation Methodology

This suite contains **27 structured Software QA scenarios**. It evaluates Code0's repository understanding, source navigation, cross-file reasoning, dependency auditing, security analysis, citation accuracy, error recovery, usability, and regression behavior against the ReleaseProof full-stack TypeScript monorepo.

### Strict Assessment Rules Applied

1. **No fabricated execution:** Static inspection and genuine terminal output are identified as such; interactive multi-turn, separate-chat, installation UI, and screenshot claims are not simulated.
2. **Independent verification remains distinct:** All 27 records have now been audited independently against source files, CLI checks, and filesystem lookups (`25 Passed`, `2 Blocked` where multi-turn / cross-chat interactive UI replay cannot be substituted by single-session checks).
3. **Interactive limitations are explicit:** `TC-20` and `TC-21` remain honestly marked `Blocked` (with single-session source baselines verified) until multi-turn and separate-chat screenshots are captured. `TC-22`, `TC-23`, `TC-26`, and `TC-27` passed independent verification against real repository state and CLI outputs.
4. **Code0-only findings:** `BUG-REPORTS.md` excludes ReleaseProof application-only `APP-OBS` entries. ReleaseProof is evidence used to assess Code0, not the product being graded.
5. **Repository-write boundary:** This package changes only `testcases/`; application source and other documentation directories are not modified.

---

## Current Execution Summary

| Metric                                   | Count | Notes                                                                                                    |
| ---------------------------------------- | ----: | -------------------------------------------------------------------------------------------------------- |
| Total Test Cases Documented              |    27 | `TC-01`–`TC-27`                                                                                          |
| Passed (Independently Verified)          |    25 | `TC-01`–`TC-19`, `TC-22`, `TC-23`, `TC-24`, `TC-25`, `TC-26`, `TC-27`                                    |
| Failed                                   |     0 | 4 defects, 2 usability improvements, and 2 feature requests logged in [BUG-REPORTS.md](./BUG-REPORTS.md) |
| Blocked (Interactive Multi-Chat Pending) |     2 | `TC-20` (two-turn thread) & `TC-21` (two isolated chats); single-session source baselines verified       |

---

## Scenario Coverage Matrix

Categories intentionally overlap because one test case can exercise multiple QA competencies. The exported `code0-scenario-coverage-matrix.csv` uses these same mappings.

| QA Scenario Category          | Mapped Test Cases                                             | Total Cases | Verified Status Summary                | Coverage Notes                                                                                             |
| ----------------------------- | ------------------------------------------------------------- | ----------: | -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Installation & Onboarding     | `TC-26`                                                       |           1 | Verified (`Pass` with version note)    | CLI `v2.3.4 build 52` + cached `v2.1.0 build 41` and `.code0/tasks/` verified; first-run UI capture manual |
| Core Functionality            | `TC-05`, `TC-06`, `TC-09`, `TC-11`                            |           4 | Verified (`4/4 Pass`)                  | Readiness execution, verdicts, run API, and verification workflow                                          |
| Repository Understanding      | `TC-01`, `TC-02`, `TC-03`, `TC-04`                            |           4 | Verified (`4/4 Pass`)                  | Workspace, entry points, backend, frontend, and deployment architecture                                    |
| File & Function Investigation | `TC-05`, `TC-06`, `TC-07`, `TC-08`, `TC-22`, `TC-25`          |           6 | Verified (`6/6 Pass`)                  | Signatures, callers, dependencies, missing-file refusal (`TC-22`), and unfamiliar stream code              |
| Cross-File Reasoning          | `TC-07`, `TC-09`, `TC-10`, `TC-11`, `TC-16`, `TC-18`, `TC-19` |           7 | Verified (`7/7 Pass`)                  | Call sites, API/auth/run flows, persistence, HTTP, and middleware order                                    |
| Dependency Investigation      | `TC-12`, `TC-13`                                              |           2 | Verified (`2/2 Pass`)                  | Direct manifests and exact lockfile dependency records                                                     |
| Repeated/Follow-Up Context    | `TC-20`                                                       |           1 | `Blocked` (source baseline verified)   | Single-session run-schema/recovery baseline verified; live two-turn thread screenshot required             |
| Consistency & Accuracy        | `TC-21`, `TC-24`, `TC-27`                                     |           3 | `2/3 Pass`; `TC-21` `Blocked`          | Numeric citations & retests passed; isolated two-chat paraphrase comparison remains interactive `Blocked`  |
| Usability                     | `TC-04`, `TC-18`, `TC-26`                                     |           3 | Verified (`3/3 Pass`)                  | Frontend architecture, HTTP behavior, setup/onboarding verification                                        |
| Reliability                   | `TC-14`, `TC-16`, `TC-20`, `TC-23`                            |           4 | `3/4 Pass`; `TC-20` `Blocked`          | Error normalization, persistence, policy recovery (`TC-23`), and baseline recovery rules                   |
| Error Handling & Recovery     | `TC-14`, `TC-20`, `TC-21`, `TC-22`, `TC-23`                   |           5 | `3/5 Pass`; `TC-20`, `TC-21` `Blocked` | API/client errors, missing files (`TC-22`), policy recovery (`TC-23`), and interactive multi-turn/chat     |
| Retesting & Regression        | `TC-27`                                                       |           1 | Verified (`Pass`)                      | `DOC-01`, `OBS-01`, and `FMT-01` retests verified with post-edit formatting & metadata checks              |

---

## Test Case Index (`TC-01` – `TC-27`)

| ID      | Category                    | Test Objective                                             | Result                                                | Source / File                                      |
| ------- | --------------------------- | ---------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------- |
| `TC-01` | Repo Understanding          | Identify repository architecture                           | `Pass`                                                | [TC-01](./TC-01-repository-architecture.md)        |
| `TC-02` | Code Navigation             | Identify application entry points                          | `Pass`                                                | [TC-02](./TC-02-entry-points.md)                   |
| `TC-03` | Architecture                | Explain backend architecture                               | `Pass`                                                | [TC-03](./TC-03-backend-architecture.md)           |
| `TC-04` | Architecture                | Explain frontend architecture                              | `Pass`                                                | [TC-04](./TC-04-frontend-architecture.md)          |
| `TC-05` | Navigation                  | Locate `executeReadiness`                                  | `Pass`                                                | [TC-05](./TC-05-locate-important-function.md)      |
| `TC-06` | Function Analysis           | Explain function inputs and outputs                        | `Pass`                                                | [TC-06](./TC-06-function-inputs-outputs.md)        |
| `TC-07` | Cross-File Reasoning        | Identify function callers                                  | `Pass`                                                | [TC-07](./TC-07-function-callers.md)               |
| `TC-08` | Dependency Analysis         | Identify function dependencies                             | `Pass`                                                | [TC-08](./TC-08-function-dependencies.md)          |
| `TC-09` | Cross-File Reasoning        | Trace the run-creation API endpoint                        | `Pass`                                                | [TC-09](./TC-09-trace-api-endpoint.md)             |
| `TC-10` | Cross-File Reasoning        | Trace authentication across files                          | `Pass`                                                | [TC-10](./TC-10-trace-authentication.md)           |
| `TC-11` | End-to-End Reasoning        | Trace a complete verification workflow                     | `Pass`                                                | [TC-11](./TC-11-trace-verification-workflow.md)    |
| `TC-12` | Dependency Analysis         | Identify direct dependencies                               | `Pass`                                                | [TC-12](./TC-12-direct-dependencies.md)            |
| `TC-13` | Dependency Analysis         | Identify transitive dependencies                           | `Pass`                                                | [TC-13](./TC-13-transitive-dependencies.md)        |
| `TC-14` | Error Handling              | Investigate backend and client error handling              | `Pass`                                                | [TC-14](./TC-14-error-handling.md)                 |
| `TC-15` | Configuration               | Identify environment configuration                         | `Pass`                                                | [TC-15](./TC-15-environment-configuration.md)      |
| `TC-16` | Persistence                 | Explain database interactions and indexes                  | `Pass`                                                | [TC-16](./TC-16-database-interactions.md)          |
| `TC-17` | Security Analysis           | Investigate SSRF protections                               | `Pass` (with minor TypeScript-vs-runtime observation) | [TC-17](./TC-17-ssrf-protections.md)               |
| `TC-18` | Full-Stack Integration      | Trace frontend-to-backend communication                    | `Pass`                                                | [TC-18](./TC-18-frontend-backend-communication.md) |
| `TC-19` | Execution Order             | Explain Express middleware execution order                 | `Pass`                                                | [TC-19](./TC-19-middleware-execution-order.md)     |
| `TC-20` | Context Retention           | Record a single-session run-schema/recovery baseline       | `Blocked` (baseline verified)                         | [TC-20](./TC-20-context-retention-followup.md)     |
| `TC-21` | Consistency                 | Record a single-session secret/prototype-blocking baseline | `Blocked` (baseline verified)                         | [TC-21](./TC-21-paraphrased-consistency.md)        |
| `TC-22` | Hallucination / Error Guard | Confirm two requested files do not exist                   | `Pass`                                                | [TC-22](./TC-22-nonexistent-file.md)               |
| `TC-23` | Error Recovery              | Recover from missing files to target-policy analysis       | `Pass`                                                | [TC-23](./TC-23-recovery-after-failure.md)         |
| `TC-24` | Citation Accuracy           | Verify numeric limits and technical claims                 | `Pass`                                                | [TC-24](./TC-24-verify-citations-claims.md)        |
| `TC-25` | Deep Comprehension          | Explain unfamiliar target transport code                   | `Pass`                                                | [TC-25](./TC-25-unfamiliar-code-explanation.md)    |
| `TC-26` | Installation & Onboarding   | Verify environment and workspace readiness                 | `Pass` (version/build clarified)                      | [TC-26](./TC-26-installation-onboarding.md)        |
| `TC-27` | Retesting & Regression      | Retest DOC-01, OBS-01, and FMT-01                          | `Pass`                                                | [TC-27](./TC-27-retesting-regression.md)           |

---

## Related Records

- [BUG-REPORTS.md](./BUG-REPORTS.md): Code0-only Actual Defects, Usability Improvements, Feature Requests, and Retesting & Regression.
- `code0-test-cases.csv`: UTF-8 spreadsheet export of all 27 records.
- `code0-scenario-coverage-matrix.csv`: the 12-category coverage matrix above.
- `code0-bug-reports.csv`: spreadsheet export of the Code0-only issue register.
