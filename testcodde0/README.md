# Code0 VS Code Extension QA Test Suite (`testcodde0`)

- **Product Under Test:** Code0 / CodeZero VS Code Extension (`frigga.code0`)
- **AI Model Displayed:** Kimi 3.1 Pro
- **Test Repository:** `ReleaseProof` (<https://github.com/tarunshetty125/ReleaseProof>)
- **Evaluation Scope:** Genuine Code0 inspection & documentation accuracy (automated ReleaseProof Vitest/Playwright tests are excluded from these counts)

## Current Execution Summary

| Metric                                  | Count | Notes                                                                                                      |
| --------------------------------------- | ----: | ---------------------------------------------------------------------------------------------------------- |
| Total Test Cases Documented             |    25 | `TC-01`–`TC-25`                                                                                            |
| Passed (Verified Against Source)        |    12 | `TC-01`, `TC-02`, `TC-03`, `TC-05`, `TC-06`, `TC-07`, `TC-08`, `TC-09`, `TC-11`, `TC-12`, `TC-14`, `TC-17` |
| Failed                                  |     0 | 4 genuine defects / observations logged in [BUG-REPORTS.md](./BUG-REPORTS.md)                              |
| Blocked (Interactive / Remaining Cases) |    13 | Partial or unexecuted specific prompts (`TC-04`, `TC-10`, `TC-13`, `TC-15`, `TC-16`, `TC-18`–`TC-25`)      |

> **Recommended Assessment Packaging:** Keep this QA folder **outside** the `ReleaseProof` Git repository (`code0-qa-assessment/`) when submitting so `ReleaseProof` remains clean, while `ReleaseProof/docs/codezero/` and `ReleaseProof/docs/assessment/code0-activity-log.md` record the completed Code0 development activities inside the project repo.

---

## Test Case Index (`TC-01` – `TC-25`)

| ID      | Category                    | Test Objective                                               | Result                    | Source / File                                      |
| ------- | --------------------------- | ------------------------------------------------------------ | ------------------------- | -------------------------------------------------- |
| `TC-01` | Repo Understanding          | Identify repository architecture                             | `Pass` (minor doc defect) | [TC-01](./TC-01-repository-architecture.md)        |
| `TC-02` | Code Navigation             | Identify application entry points                            | `Pass`                    | [TC-02](./TC-02-entry-points.md)                   |
| `TC-03` | Architecture                | Explain backend architecture                                 | `Pass`                    | [TC-03](./TC-03-backend-architecture.md)           |
| `TC-04` | Architecture                | Explain frontend architecture                                | `Blocked` (partial only)  | [TC-04](./TC-04-frontend-architecture.md)          |
| `TC-05` | Navigation                  | Locate an important function (`executeReadiness`)            | `Pass`                    | [TC-05](./TC-05-locate-important-function.md)      |
| `TC-06` | Function Analysis           | Explain function inputs and outputs                          | `Pass`                    | [TC-06](./TC-06-function-inputs-outputs.md)        |
| `TC-07` | Cross-File Reasoning        | Identify function callers                                    | `Pass`                    | [TC-07](./TC-07-function-callers.md)               |
| `TC-08` | Dependency Analysis         | Identify function dependencies                               | `Pass`                    | [TC-08](./TC-08-function-dependencies.md)          |
| `TC-09` | Cross-File Reasoning        | Trace an API endpoint (`POST /api/releases/:releaseId/runs`) | `Pass`                    | [TC-09](./TC-09-trace-api-endpoint.md)             |
| `TC-10` | Cross-File Reasoning        | Trace authentication across files                            | `Blocked` (partial only)  | [TC-10](./TC-10-trace-authentication.md)           |
| `TC-11` | End-to-End Reasoning        | Trace a complete verification workflow                       | `Pass`                    | [TC-11](./TC-11-trace-verification-workflow.md)    |
| `TC-12` | Dependency Analysis         | Identify direct dependencies                                 | `Pass` (note scope)       | [TC-12](./TC-12-direct-dependencies.md)            |
| `TC-13` | Dependency Analysis         | Identify transitive dependencies (`package-lock.json`)       | `Blocked`                 | [TC-13](./TC-13-transitive-dependencies.md)        |
| `TC-14` | Error Handling              | Investigate backend & client error handling                  | `Pass`                    | [TC-14](./TC-14-error-handling.md)                 |
| `TC-15` | Configuration               | Identify required environment configuration                  | `Blocked` (partial only)  | [TC-15](./TC-15-environment-configuration.md)      |
| `TC-16` | Persistence                 | Explain database interactions & indexes                      | `Blocked` (partial only)  | [TC-16](./TC-16-database-interactions.md)          |
| `TC-17` | Security Analysis           | Investigate SSRF security protections                        | `Pass`                    | [TC-17](./TC-17-ssrf-protections.md)               |
| `TC-18` | Full-Stack Integration      | Trace frontend-to-backend communication                      | `Blocked` (partial only)  | [TC-18](./TC-18-frontend-backend-communication.md) |
| `TC-19` | Execution Order             | Explain Express middleware execution order                   | `Blocked`                 | [TC-19](./TC-19-middleware-execution-order.md)     |
| `TC-20` | Context Retention           | Test context retention with follow-up questions              | `Blocked` (interactive)   | [TC-20](./TC-20-context-retention-followup.md)     |
| `TC-21` | Consistency                 | Ask the same technical question differently & compare        | `Blocked` (interactive)   | [TC-21](./TC-21-paraphrased-consistency.md)        |
| `TC-22` | Hallucination / Error Guard | Request investigation of a nonexistent file                  | `Blocked` (interactive)   | [TC-22](./TC-22-nonexistent-file.md)               |
| `TC-23` | Error Recovery              | Test recovery after an unsuccessful request                  | `Blocked` (interactive)   | [TC-23](./TC-23-recovery-after-failure.md)         |
| `TC-24` | Citation Accuracy           | Verify source file references and technical claims           | `Blocked`                 | [TC-24](./TC-24-verify-citations-claims.md)        |
| `TC-25` | Deep Comprehension          | Explain unfamiliar code (`readResponseBody` / IP pinning)    | `Blocked` (partial only)  | [TC-25](./TC-25-unfamiliar-code-explanation.md)    |

- **Bug Reports & Observations:** See [BUG-REPORTS.md](./BUG-REPORTS.md).
