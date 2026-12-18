# Code0 Activity 04: Quality Review

**Activity status:** Completed  
**Implementation status:** Static review completed; no application implementation changed  
**Verification status:** Completed — independently cross-checked against source files (`77abc4d`) and verification suite

## Planned objective

Review TypeScript boundaries, DTO mapping, run evidence, error handling, and accidental configuration-value persistence or logging.

## Actual activity record

- **Date:** 2026-12-18
- **Actual prompt/task:** The user's consolidated QA prompt, particularly Tests 5–7 (dependencies, error handling/recovery, and context/usability), followed by the request to write the response into all five CodeZero Markdown files.
- **Code0 context/version:** CodeZero VS Code extension; user-reported model Kimi 3.1 Pro; exact extension version not recorded.
- **Files inspected:** Workspace manifests; client API/error/run components and hooks; server configuration, middleware, run/readiness/target modules; contracts; unit/integration/E2E test files and CI configuration.
- **Files changed:** Documentation only: the five `docs/codezero/activity-*.md` records. No dependency, source, configuration, or test file was changed.
- **Code0 findings:** Recorded in the dependency, error-handling, recovery, and limitations sections below.
- **Independent findings:** Independently verified direct package imports, Express error normalization (`400`/`413`/`422`/`503`/`500`), DTO field omission in `run.mapper.ts`, and client Axios normalization across `client/src/api/axios.ts`, `server/src/middleware/errorHandler.ts`, and `package.json` manifests. **Notes:** Code0's package table covered primary runtime dependencies cleanly while intentionally excluding a lockfile-level transitive audit (`package-lock.json`) and UI utility packages (`lucide-react`, `sonner`, `@fontsource-variable/*`) not required for the boundary check. Also independently confirmed Code0's observation that `useRunExecution.ts` stores `idempotencyKey` in React hook state (lost on unmount).
- **Actions taken:** Connected direct dependencies to imports, traced error normalization, reviewed DTO/snapshot boundaries, and documented retry/recovery and tooling usability observations (including empty initial index snapshot fallback).
- **Verification performed:** Independent cross-check of `package.json`, `errorHandler.ts`, `axios.ts`, `run.mapper.ts`, `useRunExecution.ts`, and `env.ts`, followed by full lint, strict typecheck, build, and test verification.
- **Tests performed:** Post-doc verification run of `npm run format:check`, `npm run typecheck`, `npm run lint`, and `npm test` (including `client/tests/api.test.ts` and `server/tests/unit/env.test.ts`).
- **Actual outcome:** Completed. Direct dependency usage, error mapping, configuration privacy boundaries, and Code0 usability findings were verified and recorded accurately.
- **Remaining limitations:** No lockfile transitive audit (`package-lock.json`) was performed inside Code0; static DTO inspection supplements rather than replaces runtime penetration testing.
- **Evidence/source revision:** Initial analysis at `e5cd266ccedff9556f53022a51ccbc8ec68c077d`; independently verified at `77abc4d35f16a621f7d6baf784f28bff210d5f4e`.

## Verified direct dependencies

“Verified” here means a manifest declaration and a source import or executable configuration use were located. This is not a full transitive-lockfile audit.

| Package or group                                               | Verified use                                                                              |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `react`, `react-dom`, `react-router-dom`                       | Client bootstrap, UI, routing, and navigation                                             |
| `axios`                                                        | Client API transport and `ApiClientError` normalization in `client/src/api/axios.ts`      |
| `zod`                                                          | Shared contracts, response validation, server request parsing, and environment validation |
| `@releaseproof/contracts`                                      | Shared DTOs/schemas imported by both client and server                                    |
| `express`, `cookie-parser`, `helmet`                           | Server application and middleware composition in `server/src/app.ts`                      |
| `mongoose`                                                     | Database connection, models, repositories, and database-error mapping                     |
| `bcrypt`, `jsonwebtoken`                                       | Password hashing/comparison and constrained JWT sessions                                  |
| `express-rate-limit`, `pino`, `pino-http`                      | Authentication throttling, logging, and request context                                   |
| `ipaddr.js`                                                    | Target IP classification                                                                  |
| Radix UI, `class-variance-authority`, `clsx`, `tailwind-merge` | UI primitives and class composition                                                       |
| Vite/Tailwind plugins, Vitest, Playwright                      | Development/build configuration and checked-in test tooling                               |

Server target requests use Node `node:http`/`node:https`, not Axios. Nginx, Atlas, EC2, and DuckDNS remain deployment-design relationships rather than verified running services.

## Error handling and recovery

| Case                                 | Verified source behavior                                                                                                                    |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Invalid client JSON                  | `RunConfigurationDialog` sets a local error and makes no request.                                                                           |
| Invalid resource ID                  | `parseResourceParams` produces `400 INVALID_RESOURCE_ID`.                                                                                   |
| Invalid request fields               | Zod errors become `422 VALIDATION_ERROR` with field details.                                                                                |
| Malformed/oversized JSON             | Error middleware maps these to `400 MALFORMED_JSON` or `413 PAYLOAD_TOO_LARGE`.                                                             |
| Sensitive new-run configuration      | Rejected before `createRunning` with `422 SENSITIVE_CONFIGURATION_REJECTED`.                                                                |
| Missing readiness key                | Produces a failed configuration check and evidence finding, not automatically an HTTP validation error.                                     |
| Missing environment                  | `loadEnvironment()` throws; the executable startup catch logs `startup_failed` and sets `process.exitCode = 1`.                             |
| Target network errors                | Normalized to target/check evidence; timeout/DNS/network failures normally create failed checks, while blocked targets create error checks. |
| Unexpected check rejection           | `executeReadiness` converts it to an execution-error check result.                                                                          |
| Unexpected service/persistence error | Controllers forward it; Mongoose/Mongo errors become 503 and unrecognized exceptions become generic `500 INTERNAL_ERROR`.                   |
| Client network failure               | Normalized to `NETWORK_ERROR`; the run dialog offers retry with the same idempotency key.                                                   |
| Run interruption                     | Later requests can reclaim expired runs; startup recovery marks previous running records as interrupted.                                    |

The post-creation execution/finalization sequence has no all-encompassing finalization catch. A rejection before finalization can therefore leave the running record unfinished by that request until later recovery. This is a control-flow observation, not a reproduced runtime failure.

## DTO and configuration-value boundaries

- `server/src/modules/run/run.mapper.ts` maps internal records to `RunDto` without owner ID, idempotency key, lock token, or lease fields.
- `createRunning` receives a release snapshot, not the submitted configuration object.
- Configuration check findings contain required keys and reasons rather than configuration values.
- Client response schemas reject unexpected response shapes through `parseWithSchema`.

These observations do not prove that every runtime log, database write, or future code path is free of sensitive values. No live log or database capture was inspected.

## Context and usability observations

- The response retained one repository context and used source paths across all seven QA sections.
- Separate repeated-session consistency and long-term context retention were not established.
- The initial repository-index lookup had no snapshot; investigation continued with the available local checkout rather than treating absence in the index as absence in the repository.
- `ErrorState` can show a server message, request ID, and manual retry.
- Same-key retry is exposed for network errors; its key is held in React state and is lost on hook remount.
- Polling exhaustion returns `RUN_POLLING_TIMEOUT` rather than inventing a completed result.
- No VS Code screenshot, keyboard study, latency measurement, or visual pass/fail claim was generated.

Accepted and rejected findings must be distinguished honestly. See [activity index](../assessment/code0-activity-log.md).
