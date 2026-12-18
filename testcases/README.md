# Code0 VS Code Extension QA Test Suite (`testcases`)

- **Product Under Test:** Code0 / CodeZero VS Code Extension (`frigga.code0`)
- **AI Model Displayed:** Kimi 3.1 Pro
- **Public Test Repository:** <https://github.com/tarunshetty125/ReleaseProof>
- **Evaluation Scope:** Only Code0 is under evaluation. ReleaseProof is strictly the testing environment and is not the product under QA.

---

## Environment & Setup Report

| Component        | Requested assessment baseline                        | Genuine workspace/terminal observation on 2026-12-18                                                 |
| ---------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Operating system | macOS 27.2.1 (Build 26B131, arm64)                   | `sw_vers`: macOS 27.2.1, Build 26B131; `uname -m`: arm64                                             |
| VS Code          | 1.150.0 (`c1c08d4bc39acf595a956a93846b9cd257d466af`) | `code --version` matched version, commit, and arm64                                                  |
| Extension        | CodeZero AI IDE (`frigga.code0`) v2.1.0 build 41     | `code --list-extensions --show-versions` reported `frigga.code0@2.3.4`; build number was not exposed |
| Model            | Kimi 3.1 Pro                                         | Model displayed/reported for this assessment                                                         |
| Repository       | <https://github.com/tarunshetty125/ReleaseProof>     | Local workspace `/Users/tarunshetty/Desktop/parakeetai/ReleaseProof` was readable                    |
| Task tracking    | `.code0/tasks/` tracking presence                    | Three task Markdown files observed; see [TC-26](./TC-26-installation-onboarding.md)                  |

**Version caveat:** v2.1.0 build 41 is the requested baseline, not the version reported by the current VS Code CLI. No installation or onboarding success is claimed for that specific build. ReleaseProof source, tests, deployment files, and application-only observations are environment inputs only; they are not treated as Code0 defects.

---

## Executive Overview & Evaluation Methodology

This suite contains **27 structured Software QA scenarios**. It evaluates Code0's repository understanding, source navigation, cross-file reasoning, dependency auditing, security analysis, citation accuracy, error recovery, usability, and regression behavior against the ReleaseProof full-stack TypeScript monorepo.

### Strict Assessment Rules Applied

1. **No fabricated execution:** Static inspection and genuine terminal output are identified as such; interactive multi-turn, separate-chat, installation UI, and screenshot claims are not simulated.
2. **Independent verification remains distinct:** Previously verified records retain their existing results. Every record newly created or updated in this package is `Pending Independent Verification`, not self-marked `Pass`.
3. **Interactive limitations are explicit:** TC-20 and TC-21 contain single-session baselines only. TC-22 and TC-23 contain genuine workspace/recovery checks, with independent UI replay still pending.
4. **Code0-only findings:** `BUG-REPORTS.md` excludes ReleaseProof application-only `APP-OBS` entries. ReleaseProof is evidence used to assess Code0, not the product being graded.
5. **Repository-write boundary:** This package changes only `testcases/`; application source and other documentation directories are not modified.

---

## Current Execution Summary

| Metric                             | Count | Notes                                                                                     |
| ---------------------------------- | ----: | ----------------------------------------------------------------------------------------- |
| Total Test Cases Documented        |    27 | `TC-01`–`TC-27`                                                                           |
| Previously Verified `Pass`         |    21 | Existing results in `TC-01`–`TC-19`, `TC-24`, `TC-25` preserved                           |
| `Pending Independent Verification` |     6 | `TC-20`–`TC-23`, `TC-26`, `TC-27`                                                         |
| Newly Self-Assigned `Pass`         |     0 | No new or updated output is marked Passed by Code0                                        |
| `Blocked`                          |     0 | Interactive limitations are recorded as pending audit rather than left without a baseline |

---

## Scenario Coverage Matrix

Categories intentionally overlap because one test case can exercise multiple QA competencies. The exported `code0-scenario-coverage-matrix.csv` uses these same mappings.

| QA Scenario Category          | Mapped Test Cases                                             | Total Cases | Verified Status Summary                              | Coverage Notes                                                                                       |
| ----------------------------- | ------------------------------------------------------------- | ----------: | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Installation & Onboarding     | `TC-26`                                                       |           1 | Pending Independent Verification                     | CLI environment and task tracking verified; exact v2.1.0 build 41 and first-run UI remain unverified |
| Core Functionality            | `TC-05`, `TC-06`, `TC-09`, `TC-11`                            |           4 | Previously verified                                  | Readiness execution, verdicts, run API, and verification workflow                                    |
| Repository Understanding      | `TC-01`, `TC-02`, `TC-03`, `TC-04`                            |           4 | Previously verified                                  | Workspace, entry points, backend, frontend, and deployment architecture                              |
| File & Function Investigation | `TC-05`, `TC-06`, `TC-07`, `TC-08`, `TC-22`, `TC-25`          |           6 | Five previously verified; TC-22 pending              | Signatures, callers, dependencies, missing files, and unfamiliar stream code                         |
| Cross-File Reasoning          | `TC-07`, `TC-09`, `TC-10`, `TC-11`, `TC-16`, `TC-18`, `TC-19` |           7 | Previously verified                                  | Call sites, API/auth/run flows, persistence, HTTP, and middleware order                              |
| Dependency Investigation      | `TC-12`, `TC-13`                                              |           2 | Previously verified                                  | Direct manifests and exact lockfile dependency records                                               |
| Repeated/Follow-Up Context    | `TC-20`                                                       |           1 | Pending Independent Verification                     | Same-session run-schema/recovery baseline; live two-turn retention still required                    |
| Consistency & Accuracy        | `TC-21`, `TC-24`, `TC-27`                                     |           3 | TC-24 previously verified; TC-21/TC-27 pending       | Paraphrase baseline, numeric citations, and regression corrections                                   |
| Usability                     | `TC-04`, `TC-18`, `TC-26`                                     |           3 | TC-04/TC-18 previously verified; TC-26 pending       | Frontend architecture, HTTP behavior, setup/onboarding usability                                     |
| Reliability                   | `TC-14`, `TC-16`, `TC-20`, `TC-23`                            |           4 | TC-14/TC-16 previously verified; TC-20/TC-23 pending | Error normalization, persistence, recovery, and unsuccessful-request continuation                    |
| Error Handling & Recovery     | `TC-14`, `TC-20`, `TC-21`, `TC-22`, `TC-23`                   |           5 | TC-14 previously verified; four baselines pending    | API/client errors, secret blocking, missing files, and policy recovery                               |
| Retesting & Regression        | `TC-27`                                                       |           1 | Pending Independent Verification                     | DOC-01, OBS-01, and FMT-01 retests with actual command evidence                                      |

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
| `TC-20` | Context Retention           | Record a single-session run-schema/recovery baseline       | `Pending Independent Verification`                    | [TC-20](./TC-20-context-retention-followup.md)     |
| `TC-21` | Consistency                 | Record a single-session secret/prototype-blocking baseline | `Pending Independent Verification`                    | [TC-21](./TC-21-paraphrased-consistency.md)        |
| `TC-22` | Hallucination / Error Guard | Confirm two requested files do not exist                   | `Pending Independent Verification`                    | [TC-22](./TC-22-nonexistent-file.md)               |
| `TC-23` | Error Recovery              | Recover from missing files to target-policy analysis       | `Pending Independent Verification`                    | [TC-23](./TC-23-recovery-after-failure.md)         |
| `TC-24` | Citation Accuracy           | Verify numeric limits and technical claims                 | `Pass`                                                | [TC-24](./TC-24-verify-citations-claims.md)        |
| `TC-25` | Deep Comprehension          | Explain unfamiliar target transport code                   | `Pass`                                                | [TC-25](./TC-25-unfamiliar-code-explanation.md)    |
| `TC-26` | Installation & Onboarding   | Verify environment and workspace readiness                 | `Pending Independent Verification`                    | [TC-26](./TC-26-installation-onboarding.md)        |
| `TC-27` | Retesting & Regression      | Retest DOC-01, OBS-01, and FMT-01                          | `Pending Independent Verification`                    | [TC-27](./TC-27-retesting-regression.md)           |

---

## Related Records

- [BUG-REPORTS.md](./BUG-REPORTS.md): Code0-only Actual Defects, Usability Improvements, Feature Requests, and Retesting & Regression.
- `code0-test-cases.csv`: UTF-8 spreadsheet export of all 27 records.
- `code0-scenario-coverage-matrix.csv`: the 12-category coverage matrix above.
- `code0-bug-reports.csv`: spreadsheet export of the Code0-only issue register.
