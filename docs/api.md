# API Contract

**Document status:** Approved design  
**Implementation status:** Implemented (standalone `GET /api/demo-targets` omitted; UI uses static `demoPresets.ts`)  
**Verification status:** Verified via contract, integration, E2E, Docker, and hosted HTTPS checks

This is the canonical HTTP contract. Do not add fields, endpoints, statuses, or error codes without product-owner approval.

## Conventions

- Base path: `/api`.
- Success: `{ "data": ... }`; lists may include `meta`.
- Error: `{ "error": { "code", "message", "details?" }, "requestId" }`.
- Error details contain `{ "field", "message" }`; `details` is optional, not nullable.
- `X-Request-Id` is a UUID response header.
- Dates are UTC ISO-8601 strings and IDs are 24-character hexadecimal ObjectId strings.
- Mutations require the expected `Origin`; JSON bodies use `Content-Type: application/json`.
- Pagination defaults to `page=1`, `limit=20`; limit is 1–50. Out-of-range pages return an empty list, not 404.
- Sort values are endpoint whitelists.

Pagination metadata is:

```json
{
  "page": 1,
  "limit": 20,
  "total": 1,
  "totalPages": 1,
  "hasNext": false,
  "hasPrevious": false
}
```

## Domain values

- Environment: `development`, `staging`, `production`.
- Run status: `running`, `completed`.
- Run verdict: `passed`, `failed`, `error`, or `null` while running.
- Verification status: `unverified`, `running`, `passed`, `failed`, `error`.
- Check type: `health`, `version`, `configuration`.
- Check status: `pending`, `passed`, `failed`, `error`.
- Configuration finding reason: `missing`, `empty`, `placeholder`, `invalid_type`.

## Health

### `GET /api/health`

Public. Approved HTTP 200 response:

```json
{
  "data": {
    "status": "ok",
    "database": "up",
    "timestamp": "2026-12-17T08:30:00.000Z"
  }
}
```

Database ping failure requires HTTP 503, `status: "unavailable"`, and `database: "down"`. **Product-owner decision required:** the complete 503 envelope, including whether `timestamp` is required, is not explicitly frozen.

**Product-owner decision required:** no draining-specific health status or body is approved. Before the server listens, health is connection-unavailable. No `/api/ready` endpoint is approved.

## Authentication

### `POST /api/auth/register`

Body:

```json
{ "name": "Demo User", "email": "demo@releaseproof.local", "password": "StrongDemoPass123" }
```

Returns 201 with `{ "data": { "user": { "id", "name", "email" } } }` and sets `releaseproof_session`. Name is trimmed to 1–80 characters, email is validated to 254 characters and normalized to lowercase, and unknown request fields are rejected. Errors: 409 `EMAIL_ALREADY_EXISTS`, 422 `VALIDATION_ERROR`, 429 `RATE_LIMITED`.

### `POST /api/auth/login`

Body contains `email` and `password`. Returns 200 with the same user shape and session cookie. Unknown email and wrong password both return 401 `INVALID_CREDENTIALS`. Validation and rate-limit failures use 422 and 429.

### `POST /api/auth/logout`

No body. Exact Origin is required, but a valid session is not required so repeated logout is safe. Returns 204 and expires the cookie with matching attributes.

### `GET /api/auth/me`

Authenticated. Returns 200 with the user DTO. Missing/invalid sessions use 401 `AUTH_REQUIRED` or `INVALID_SESSION`.

### Session contract

- Cookie: `releaseproof_session`, HttpOnly, SameSite Strict, Path `/`, no Domain, two-hour lifetime.
- Secure is disabled for localhost development and enabled in production.
- JWT uses HS256, issuer `releaseproof`, audience `releaseproof-web`, and two-hour expiry.
- Passwords are 12–72 UTF-8 bytes and bcrypt cost 12.
- Logout does not revoke a copied JWT before expiry.

### Authentication rate-limit implementation defaults

These numeric values are configurable implementation defaults, **not product-owner-approved numeric contracts**:

- Registration: 20 requests per client IP per hour.
- Login: 10 requests per client IP per 15 minutes.
- Configuration: `AUTH_REGISTER_RATE_LIMIT_MAX`, `AUTH_REGISTER_RATE_LIMIT_WINDOW_MS`, `AUTH_LOGIN_RATE_LIMIT_MAX`, and `AUTH_LOGIN_RATE_LIMIT_WINDOW_MS`.
- Values are validated centrally and tests inject smaller limits. All limits return 429 `RATE_LIMITED` in the standard error envelope.

## Services

### `POST /api/services`

Body:

```json
{ "name": "Billing API", "description": "Demo billing service" }
```

Returns 201 with `{ "data": { "service": { "id", "name", "description", "createdAt", "updatedAt" } } }`. Duplicate normalized names return 409 `SERVICE_ALREADY_EXISTS`.

### `GET /api/services`

Authenticated; supports `page`, `limit`, `search`, and `sort=name|-name|createdAt|-createdAt`. Returns service DTOs and pagination metadata. Default sort is `-createdAt`; every sort has a deterministic `_id` ascending tie-breaker. Search is a case-insensitive escaped substring match on service name.

### `GET /api/services/:serviceId`

Returns `{ "data": { "service": ... } }`; missing or unowned resources return 404 `SERVICE_NOT_FOUND`.

### `PATCH /api/services/:serviceId`

Accepts `name`, `description`, or both; at least one is required. Returns the updated service. Errors include 404, 409 duplicate name, and 422 validation.

## Releases

Release target DTO:

```json
{
  "baseUrl": "http://backend:5000/internal/demo-targets/healthy",
  "healthPath": "/health",
  "expectedHealthStatus": 200,
  "versionPath": "/version",
  "versionField": "version"
}
```

### `POST /api/releases`

Body contains `serviceId`, `version`, `environment`, the complete `target`, and `requiredConfigKeys`. Required keys contain 1–20 unique safe dotted paths. Returns 201 with a release DTO whose `verificationStatus` is `unverified` and `latestRun` is null.

Errors: 404 `SERVICE_NOT_FOUND`, 409 `RELEASE_ALREADY_EXISTS`, 422 `TARGET_NOT_ALLOWED`, and 422 `VALIDATION_ERROR`.

### `GET /api/releases`

Supports `page`, `limit`, `serviceId`, `environment`, `verificationStatus`, `search`, and `sort=createdAt|-createdAt|version|-version`. Default sort is `-createdAt`; every sort has a deterministic `_id` ascending tie-breaker. Search is a case-insensitive escaped substring match on version. Status is derived from the newest run before pagination.

Save-time target validation requires public HTTPS with effective port 443 and a normalized origin/path-prefix match to `ALLOWED_PUBLIC_TARGET_BASE_URLS`. Empty public allowlists deny all public targets. Internal demo targets must match `DEMO_TARGET_BASE_URL` and one of `healthy`, `wrong-version`, or `unhealthy`. Health and version paths reject traversal, encoded separators, credentials, query strings, and fragments. Invalid targets return 422 `TARGET_NOT_ALLOWED` before persistence.

DNS is not resolved at release save time. Before each future outbound request, the transport revalidates the target and current DNS answers, pins the selected address, and validates the complete request path again. No selected address or DNS diagnostic is returned by release APIs.

`verificationStatus` is `unverified` only when a release has no runs. Otherwise it is `running` while the newest run is active or the newest completed verdict (`passed`, `failed`, or `error`). `latestRun` contains the actual summary with ID, status, verdict, timestamps, duration, and counts. Status filters are applied after the latest-run lookup and before pagination.

Run input is structurally validated before idempotency lookup. New-input sensitive/prototype-key validation occurs only for a new execution. Completed same-key retries return 200, running same-key retries return 202, a different key during active execution returns 409, and new finalized executions return 201. Old lock tokens cannot finalize recovered runs.

Release DTO fields are `id`, `service`, `version`, `environment`, `target`, `requiredConfigKeys`, `verificationStatus`, `latestRun`, `createdAt`, and `updatedAt`. Service is `{ "id", "name" }`.

### `GET /api/releases/:releaseId`

Returns `{ "data": { "release": ... } }`; missing/unowned releases return 404 `RELEASE_NOT_FOUND`.

### `PATCH /api/releases/:releaseId`

Editable fields: `version`, `environment`, complete `target`, and `requiredConfigKeys`. Service is immutable. At least one field is required. Errors include 404, 409 `RELEASE_ALREADY_EXISTS`, 409 `RUN_IN_PROGRESS`, and 422 target/validation errors.

## Runs

### `POST /api/releases/:releaseId/runs`

Requires `Idempotency-Key` containing a canonical UUID. Body:

```json
{
  "configuration": {
    "APP_MODE": "staging",
    "REGION": "ap-south-1",
    "MAX_CONNECTIONS": 25
  }
}
```

Configuration is a plain object, at most 16 KB serialized, depth 8, and 200 keys. Dangerous prototype-related and sensitive-looking keys are rejected. Values are processed in memory and are not stored, hashed, or logged.

| Situation                             |                                 Status |
| ------------------------------------- | -------------------------------------: |
| New execution finalized               |                 201 with completed run |
| Same key belongs to completed run     |                  200 with existing run |
| Same key belongs to running run       |                   202 with running run |
| Different key during active execution |                  409 `RUN_IN_PROGRESS` |
| Sensitive input                       | 422 `SENSITIVE_CONFIGURATION_REJECTED` |
| Invalid input/key                     |                 422 `VALIDATION_ERROR` |

Under current retrieval semantics, structurally valid same-key reuse with a different payload returns the existing run. **Product-owner decision required:** introducing different-payload conflict behavior is not approved.

A GET for a running run returns 200. Polling is bounded client behavior and never changes a server verdict or reclaims a run.

### Run evidence

Run DTO contains `id`, `release`, `status`, `verdict`, `releaseSnapshot`, `checks`, `summary`, `startedAt`, `completedAt`, and `durationMs`. It does not expose `idempotencyKey`, `lockToken`, or lease fields.

Each run has health, version, and configuration results. Health evidence contains expected/actual status. Health passes only when the actual status exactly matches the configured `expectedHealthStatus` (200–399). An expected 3xx response may pass without contacting its `Location`; all other actual statuses fail. Version checks still require HTTP 200. Configuration evidence contains required keys and findings `{ "key", "reason" }`, never values. Raw response bodies and stack traces are not returned.

Summary fields are `total`, `passed`, `failed`, `error`, and `pending`.

### `GET /api/releases/:releaseId/runs`

Supports `page`, `limit`, and `sort=createdAt|-createdAt`. Returns run summaries and pagination metadata.

### `GET /api/runs/:runId`

Returns the complete owned run. Unknown/unowned runs return 404 `RUN_NOT_FOUND`; malformed IDs return 400 `INVALID_RESOURCE_ID`.

## Demo discovery

### `GET /api/demo-targets`

Authenticated. Returns `{ "data": { "enabled", "targets" } }`. Target DTOs contain `id`, `label`, `description`, `baseUrl`, `expectedVersion`, and safe `sampleConfiguration`.

Approved scenario IDs are `healthy`, `wrong-version`, and `unhealthy`. Internal targets live under `/internal/demo-targets/...` (gated by `DEMO_TARGETS_ENABLED`); browsers do not call them directly. Current implementation mounts internal `/internal/demo-targets/...` on the server while keeping presets client-side in `client/src/config/demoPresets.ts` rather than exposing a separate `GET /api/demo-targets` endpoint.

## Error mapping

| Condition                 | Status/code                  |
| ------------------------- | ---------------------------- |
| Malformed JSON            | 400 `MALFORMED_JSON`         |
| Invalid path ID           | 400 `INVALID_RESOURCE_ID`    |
| Missing session           | 401 `AUTH_REQUIRED`          |
| Invalid session           | 401 `INVALID_SESSION`        |
| Wrong Origin              | 403 `ORIGIN_REJECTED`        |
| Missing/unowned resource  | 404 resource-specific code   |
| Oversize body             | 413 `PAYLOAD_TOO_LARGE`      |
| Wrong media type          | 415 `UNSUPPORTED_MEDIA_TYPE` |
| Unmatched API route       | 404 `NOT_FOUND`              |
| Valid JSON failing schema | 422 `VALIDATION_ERROR`       |
| Rate limit                | 429 `RATE_LIMITED`           |
| Known database outage     | 503 `DATABASE_UNAVAILABLE`   |
| Unexpected failure        | 500 `INTERNAL_ERROR`         |

Unmatched API routes use `NOT_FOUND` with the generic message `Route not found.` and the standard error envelope. This exact product-owner clarification does not change resource-specific not-found or ownership behavior.
