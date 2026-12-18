# TC-14 — Investigate Error Handling

- **Test ID:** TC-14
- **Test Objective:** Verify Code0 accurately explains how Express normalizes errors cleanly (including Request ID correlation) and how Axios normalizes errors on the client.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Investigate error handling across backend (`server/src/`) and frontend (`client/src/`). Explain how custom API errors, Zod validation errors, malformed JSON, oversized payloads, MongoDB errors, and unknown exceptions are mapped to responses, and how the React client normalizes and surfaces those errors.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 explains:

- Backend `server/src/utils/ApiError.ts` & `server/src/middleware/errorHandler.ts` (`createErrorHandler`):
  - `ApiError` -> custom `statusCode`, `code`, `message`, optional `details`.
  - `ZodError` -> HTTP `422`, `VALIDATION_ERROR`, mapped field/message details.
  - `entity.parse.failed` -> `400 MALFORMED_JSON`; `entity.too.large` -> `413 PAYLOAD_TOO_LARGE`.
  - `MongooseError` / `MongoError` -> `503 DATABASE_UNAVAILABLE`.
  - Unknown errors -> `500 INTERNAL_ERROR` with safe generic message, logging `{ requestId, statusCode, code, errorName }` cleanly.
- Client `client/src/api/axios.ts` (`normalizeApiError` + `ApiClientError`): maps server JSON `{ error, requestId }`, `ERR_CANCELED` (`REQUEST_CANCELLED`), network failures (`NETWORK_ERROR`), and triggers `auth:unauthorized` on HTTP `401` (except `/auth/login`, `/auth/register`).

## Actual Code0 Response

### Backend response mapping

`server/src/utils/ApiError.ts` carries `statusCode`, `code`, `message`, and optional structured `details`. Controllers catch and forward failures with `next(error)`; `server/src/middleware/errorHandler.ts` performs the final normalization.

| Input/error                                    | Mapping                                                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Existing `ApiError`                            | Preserves its status, code, message, and optional details.                                                                                       |
| Invalid resource params                        | `parseResourceParams` converts Zod failure to `400 INVALID_RESOURCE_ID` (`server/src/utils/parseRequest.ts`).                                    |
| Other `ZodError`                               | `422 VALIDATION_ERROR`, message `One or more fields are invalid.`, and details mapping each issue to `{ field: issue.path.join("."), message }`. |
| Body-parser `type: "entity.parse.failed"`      | `400 MALFORMED_JSON`.                                                                                                                            |
| Body-parser `type: "entity.too.large"`         | `413 PAYLOAD_TOO_LARGE`; `app.ts` configures a 32 KB JSON limit.                                                                                 |
| `MongooseError` or `mongoose.mongo.MongoError` | `503 DATABASE_UNAVAILABLE`.                                                                                                                      |
| Any other value/exception                      | `500 INTERNAL_ERROR` with generic `An unexpected error occurred.`                                                                                |

The JSON envelope is `{ error: { code, message, details? }, requestId }`. Request ID comes from `getRequestId`; the logger records status/code/error name at `warn` below 500 and `error` at 500 or above. A response is written only when headers have not already been sent. Unknown routes first reach `notFound`, which raises `404 NOT_FOUND`.

Domain code adds more specific `ApiError`s, including `401 AUTH_REQUIRED`/`INVALID_SESSION`, `403 ORIGIN_REJECTED`, `404 RELEASE_NOT_FOUND`/`RUN_NOT_FOUND`, `409 RUN_IN_PROGRESS`, `415 UNSUPPORTED_MEDIA_TYPE`, and `429 RATE_LIMITED`. `run.service.ts` specially converts a sensitive-configuration Zod issue into `422 SENSITIVE_CONFIGURATION_REJECTED` before run creation.

Target failures are often **evidence rather than HTTP exceptions**: `health.check.ts` maps timeout/DNS/network/body/redirect/encoding errors to failed checks, `TARGET_NOT_ALLOWED` to an error check `TARGET_BLOCKED`, and non-`TargetError` exceptions to execution-error checks. `executeReadiness` converts rejected check promises to execution-error results.

Startup environment/connection failures propagate out of `startServer`; the executable catch in `server/src/server.ts` logs `startup_failed` and sets `process.exitCode = 1`.

### Frontend normalization and presentation

`client/src/api/axios.ts` defines `ApiClientError` with `code`, optional HTTP `status`, `requestId`, and `details`:

- Existing `ApiClientError` is returned unchanged.
- An Axios response body containing `error` preserves its code/message/details/requestId, defaulting missing code/message to `API_ERROR`/`Request failed.`
- `AxiosError.ERR_CANCELED` becomes `REQUEST_CANCELLED`.
- Other Axios failures become `NETWORK_ERROR`.
- Non-Axios, non-API values become `UNKNOWN_ERROR`.

A non-login/register 401 dispatches `auth:unauthorized`; 403 does not. Separately, `client/src/api/contract.ts` throws `INVALID_SERVER_RESPONSE` when a shared response schema rejects the payload.

`useAsyncData` aborts superseded/unmounted requests, ignores stale generations, suppresses `REQUEST_CANCELLED` state, and retains other normalized errors. `ErrorState.tsx` displays the normalized message, optional request ID, and optional **Try again** callback. `RunConfigurationDialog.tsx` displays local JSON/Zod errors separately and offers same-idempotency-key retry only for `NETWORK_ERROR`; polling exhaustion becomes `RUN_POLLING_TIMEOUT` in `useRunExecution.ts` rather than a fabricated result.

## Relevant Source Files

- `server/src/middleware/errorHandler.ts`
- `server/src/utils/ApiError.ts`
- `server/src/middleware/notFound.ts`
- `client/src/api/axios.ts`
- `client/src/components/common/ErrorState.tsx`

## Independent Verification Method

1. Inspect backend error utilities and middleware (`ApiError.ts`, `parseRequest.ts`, `errorHandler.ts`, `notFound.ts`, `requestContext.ts`, `server.ts`) to confirm every HTTP status code, JSON envelope key, Pino log severity split (`warn` vs. `error`), and headers-sent guard.
2. Inspect domain error translation (`run.service.ts`, `health.check.ts`, `readiness.engine.ts`) and client error normalization (`axios.ts`, `contract.ts`, `useAsyncData.ts`, `useRunExecution.ts`, `RunConfigurationDialog.tsx`).

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-14-error-handling.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across backend and frontend error boundaries:
  - **Backend normalization (`errorHandler.ts:21-86`, `parseRequest.ts:5-14`):** All 7 table rows match verbatim (`ApiError` passthrough -> `400 INVALID_RESOURCE_ID` -> `422 VALIDATION_ERROR` with dotted `issue.path` details -> `400 MALFORMED_JSON` on `entity.parse.failed` -> `413 PAYLOAD_TOO_LARGE` on `entity.too.large` -> `503 DATABASE_UNAVAILABLE` on `MongooseError`/`MongoError` -> `500 INTERNAL_ERROR` with generic message). Confirmed `warn` (< 500) vs `error` (>= 500) log severity, `requestId` correlation, `!response.headersSent` guard, `404 NOT_FOUND` via `notFound.ts`, and `startup_failed` + `process.exitCode = 1` in `server.ts:157-162`.
  - **Evidence vs. HTTP separation & client handling:** Confirmed `health.check.ts:20-60` translates `TARGET_NOT_ALLOWED` to error check `TARGET_BLOCKED` and transport/redirect/encoding faults to failed checks, preventing normal target downtime from throwing HTTP 500. Client `axios.ts:24-77` matches `ApiClientError`, `REQUEST_CANCELLED` (`ERR_CANCELED`), `NETWORK_ERROR`, `UNKNOWN_ERROR`, `401` `auth:unauthorized` dispatch exclusion, `useAsyncData` generation/cancel suppression, and `RUN_POLLING_TIMEOUT`.
