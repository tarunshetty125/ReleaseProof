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

`createApp` in `server/src/app.ts:27-50` applies the following order exactly:

1. `app.disable("x-powered-by")` — Express setting, not middleware.
2. `app.set("trust proxy", dependencies.config.TRUST_PROXY_HOPS)` — setting; production config requires 1.
3. `app.use(helmet())` — baseline security headers.
4. `app.use(createRequestContext(logger))` — Pino HTTP request context, valid/generated UUID request ID, `X-Request-Id` response header, and header redaction.
5. `app.use(requireOrigin(dependencies.config.APP_ORIGIN))` — mutation Origin/Sec-Fetch-Site and JSON media-type checks.
6. `app.use(express.json({ limit: "32kb", type: "application/json" }))` — bounded JSON body parsing.
7. `app.use(cookieParser())` — parses the session cookie before feature authentication.
8. If provided, `app.use("/api/auth", auth.router)`.
9. If provided, `app.use("/api/services", services.router)`.
10. If provided, `app.use("/api/releases", releases.router)`.
11. If provided, `app.use("/api", runs.router)`; this router contains release-run and run-get routes.
12. If `DEMO_TARGETS_ENABLED` is true, mount `createInternalDemoRouter()` at `/internal/demo-targets`.
13. `app.use("/api/health", createHealthRouter(...))`.
14. `app.use(notFound)` — raises `404 NOT_FOUND` when no route matched.
15. `app.use(createErrorHandler(logger))` — terminal four-argument Express error handler.

Feature routers add their own local middleware after mounting; for example, run creation executes `authenticate` before `controller.create`, and registration/login execute their rate limiter before the auth controller.

### Why this order matters

`requireOrigin` precedes `express.json`, so disallowed origins and unsupported media types are rejected before Express spends effort parsing a potentially malformed or oversized body. Its `request.is("application/json")` decision uses request headers, while `hasRequestBody` uses transfer encoding/content length, so it does not need a parsed body. `createRequestContext` runs even earlier so rejected requests still receive/log a request ID.

`notFound` must follow every API/internal/health mount; placing it earlier would convert valid downstream routes to 404. `createErrorHandler` is last because Express enters error middleware when earlier middleware/controllers call `next(error)`, including errors from origin checks, JSON parsing, authentication, validation, services, repositories, and `notFound`. It normalizes the error and writes a response only if headers have not already been sent.

## Relevant Source Files

- `server/src/app.ts`
- `server/src/middleware/requestContext.ts`
- `server/src/middleware/requireOrigin.ts`
- `server/src/middleware/notFound.ts`
- `server/src/middleware/errorHandler.ts`

## Independent Verification Method

1. Inspect `server/src/app.ts` (`lines 27-51`) top-to-bottom to confirm every Express configuration setting, global middleware registration, conditional router mount, and terminal handler in exact sequence.
2. Inspect `server/src/middleware/requireOrigin.ts`, `requestContext.ts`, `notFound.ts`, and `errorHandler.ts` to verify the header-only request inspection, early `X-Request-Id` generation, and terminal four-argument error catching.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-19-middleware-order.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified line-by-line against `server/src/app.ts:27-51` and the four middleware modules:
  - Exact 15-step execution order matches verbatim: `disable("x-powered-by")` -> `set("trust proxy", TRUST_PROXY_HOPS)` -> `helmet()` -> `createRequestContext(logger)` -> `requireOrigin(APP_ORIGIN)` -> `express.json({ limit: "32kb", type: "application/json" })` -> `cookieParser()` -> `/api/auth` -> `/api/services` -> `/api/releases` -> `/api` (`runs`) -> conditional `/internal/demo-targets` -> `/api/health` -> `notFound` -> `createErrorHandler(logger)`.
  - Verified security ordering rationale: `createRequestContext` runs before `requireOrigin` so rejected origins still carry/log a valid UUID `X-Request-Id` (`requestContext.ts:11-21`); `requireOrigin` checks `Origin`, `Sec-Fetch-Site`, `hasRequestBody` (`transfer-encoding` / `content-length`), and `request.is("application/json")` via headers (`requireOrigin.ts:7-36`), blocking forged or non-JSON mutation requests before Express parses or buffers up to `32kb`; and terminal `notFound` + 4-argument `createErrorHandler` sit last after all mounts (`app.ts:47-48`).
