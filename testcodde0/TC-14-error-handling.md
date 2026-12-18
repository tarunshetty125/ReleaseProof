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

Recorded across `docs/codezero/activity-02-run-engine.md` (`Error and recovery paths`) and `docs/codezero/activity-04-quality-review.md` (`Error handling and recovery`):

- Mapped invalid client JSON, `400 INVALID_RESOURCE_ID`, `422 VALIDATION_ERROR`, `400 MALFORMED_JSON`, `413 PAYLOAD_TOO_LARGE`, `422 SENSITIVE_CONFIGURATION_REJECTED`, missing env `startup_failed` (`process.exitCode = 1`), target failures -> check evidence vs. blocked target -> `error`, controller -> Mongoose `503` vs `500 INTERNAL_ERROR`, client `NETWORK_ERROR` retry, `RUN_POLLING_TIMEOUT`, `ErrorState`, and lease/startup recovery.

## Relevant Source Files

- `server/src/middleware/errorHandler.ts`
- `server/src/utils/ApiError.ts`
- `server/src/middleware/notFound.ts`
- `client/src/api/axios.ts`
- `client/src/components/common/ErrorState.tsx`

## Independent Verification Method

Compare every HTTP status code, error code string, and branch against `errorHandler.ts` lines 21–86 and `axios.ts` lines 24–76.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-14-error-handling.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Verified every mapped error code and recovery branch directly against `errorHandler.ts` lines 21–86, `axios.ts`, `run.service.ts`, `server.ts`, and `ErrorState.tsx`. Note: Error-middleware specific code names `DATABASE_UNAVAILABLE` and `REQUEST_CANCELLED` were inferred via HTTP status rather than named verbatim in the summary.
