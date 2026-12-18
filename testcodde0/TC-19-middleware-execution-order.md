# TC-19 — Explain Middleware Execution Order

- **Test ID:** TC-19
- **Test Objective:** Verify Code0 reads `server/src/app.ts` carefully and reports the exact Express middleware registration order and security rationale.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Inspect `server/src/app.ts` and list the exact Express middleware, route mounts, and error handlers in execution order from top to bottom. Explain why `requireOrigin` runs before `express.json` and why `notFound` and `createErrorHandler` sit at the end.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 lists the exact sequence in `server/src/app.ts`:

1. `app.disable("x-powered-by")` + `app.set("trust proxy", config.TRUST_PROXY_HOPS)`
2. `helmet()`
3. `createRequestContext(logger)` (pino-http + `X-Request-Id` correlation + header redaction)
4. `requireOrigin(config.APP_ORIGIN)` (rejects disallowed `Origin` / `sec-fetch-site` and non-JSON mutation bodies before JSON body parsing)
5. `express.json({ limit: "32kb", type: "application/json" })`
6. `cookieParser()`
7. Route routers: `/api/auth`, `/api/services`, `/api/releases`, `/api` (`runs`), optional `/internal/demo-targets` (`DEMO_TARGETS_ENABLED`), `/api/health`
8. Terminal `notFound` (`404`) and `createErrorHandler(logger)` (4-arg Express error handler).

## Actual Code0 Response

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `server/src/app.ts`
- `server/src/middleware/requestContext.ts`
- `server/src/middleware/requireOrigin.ts`
- `server/src/middleware/notFound.ts`
- `server/src/middleware/errorHandler.ts`

## Independent Verification Method

Inspect lines 27–51 of `server/src/app.ts` and verify every middleware position matches Code0's ordered list.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-19-middleware-order.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
