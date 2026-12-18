# Implementation Guardrails

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Verified across contracts, unit/integration, Playwright E2E, isolated Docker, and live EC2/Atlas/HTTPS checks

These guardrails supplement the [architecture](architecture.md), [API](api.md), [database](database.md), and [threat model](security/threat-model.md). They cannot change those contracts.

## Run HTTP behavior

- New finalized execution: 201.
- Existing completed same-key result: 200.
- Existing running same-key result: 202.
- Different key during active execution: 409.
- GET on a running run: 200.
- A persisted failed/error verdict is still a valid run result.
- If final state cannot be persisted, do not fabricate a completed response.
- A lost POST response is retried with the same key; intentional reruns use a new key.

Polling is bounded client behavior with no frozen numeric values. It neither extends the 30-second lease nor reclaims a run. Polling timeout produces a pending/refresh state, never a client-invented verdict.

## Run lifecycle

New execution order: authenticate and authorize; structural validation; idempotency lookup; new-input privacy/target validation; active-run handling; insert running snapshot; execute checks; calculate verdict; conditionally finalize by run ID, active status, and lock token.

The unique partial active index and unique idempotency index are authoritative. Application prechecks only improve errors.

### Recovery

- Process restart: after the previous single backend terminates, every run it left `running` is interrupted, even if its lease is unexpired. Completed runs are untouched.
- Ordinary execution: only an expired lease can be reclaimed. Unexpired runs are not reclaimed because polling stopped or a new key arrived.
- Concurrent recovery: the first atomic matching transition wins; competing recovery and stale finalization do not overwrite it.
- Startup recovery occurs before traffic and before active partial-index creation.

Graceful shutdown stops new connections, allows accepted work a bounded drain, then closes HTTP and Mongoose. Drain/grace values are derived from the four-second probe, finalization, and proxy budgets; no fixed values are frozen. Forced termination relies on startup recovery.

## Idempotency

Keys are canonical UUIDs normalized to lowercase. Uniqueness is `{ release, idempotencyKey }`; keys remain with run history and have no P0 TTL.

Current behavior for a structurally valid same-key request with a different payload is retrieval of the existing run. No payload hash or `IDEMPOTENCY_CONFLICT` behavior is approved. Changing this requires product-owner approval.

## SSRF

Fail closed on uncertain parsing, allowlisting, DNS, address classification, pinning, or TLS.

- Public targets require HTTPS and effective port 443.
- Reject userinfo, query, fragment, backslash, encoded separators, traversal, alternate-IP bypasses, and prefix confusion.
- Resolve all A/AAAA records per probe and reject if any returned address is prohibited.
- Pin the outgoing connection to an approved answer; do not perform a second unchecked resolution.
- Preserve original Host/SNI and verify certificate chain and hostname.
- Never follow redirects or connect to `Location`. A health check may inspect an expected 3xx response through the health-only `allowRedirectResponse` transport option; other transport consumers reject 3xx responses.
- Enforce a four-second total probe deadline and a stream-counted 64 KB response limit.
- Reject local/private/link-local/reserved IPv4 and IPv6, mapped/transition forms that conceal destinations, and special-use ranges.

The exact internal demo base is the only private-network exception. It does not disable other controls. `/internal` is not proxied by Vite or Nginx, and demo scenarios use the same readiness engine.

## Authentication

Preserve the [session contract](api.md): cookie name/attributes, two-hour lifetime, HS256, issuer/audience validation, and logout limitations. Origin is exact on all mutations. Owner-scoped queries return 404 for unowned resources.

Passwords are **12–72 UTF-8 bytes**, not characters. Do not trim, truncate, or pre-hash to bypass bcrypt behavior. Measure bytes on client and server before hashing.

Auth and run routes require finite rate limits and existing 429 behavior. Numeric limits are operational configuration, not frozen API values. Authentication implementation defaults are 20 registrations/IP/hour and 10 logins/IP/15 minutes, validated through `AUTH_REGISTER_RATE_LIMIT_MAX`, `AUTH_REGISTER_RATE_LIMIT_WINDOW_MS`, `AUTH_LOGIN_RATE_LIMIT_MAX`, and `AUTH_LOGIN_RATE_LIMIT_WINDOW_MS`. Tests inject small limits.

Authentication uses Zod request boundaries, normalized unique email, bcrypt cost 12, HS256 with issuer `releaseproof` and audience `releaseproof-web`, and typed minimal `AuthContext`. Logout is safe to repeat without a valid session and clears matching cookie attributes; it never revokes a copied token before expiry.

## TypeScript and workspaces

Contracts export compiled `dist/index.js` and `dist/index.d.ts`, use ESM and NodeNext `.js` relative imports, and contain no Express, React, Mongoose, browser, Node-only, or database code. Build contracts before consumers.

Use strict TypeScript, `unknown` narrowing, explicit DTO mappers, and no careless `any`, unsafe assertions, duplicate DTOs, or disabled checks. Production executes compiled output without source mounts.

## Database reliability

Create indexes non-destructively after startup reconciliation. Never auto-delete duplicates or skip a failed required index. Fail startup and require a reviewed migration for other unique-data violations.

Known DB failures use the frozen 503 error mapping. Avoid unbounded buffering. Controllers never return Mongoose documents. Sensitive fields never enter DTOs.

## Service and release ownership

Service and release repositories enforce owner scope in MongoDB queries. Controllers never accept an owner ID, and release creation verifies the referenced service against the same owner. Missing and unowned resources return their approved 404 codes; malformed path IDs use 400 `INVALID_RESOURCE_ID` through the parameter-specific parser.

Normalized service names use trimmed lowercase `nameKey`. Service and release list sorts have stable ascending `_id` tie-breakers, escaped case-insensitive search, and the approved pagination bounds. Create/update duplicate-key races map to the approved 409 codes. Until run persistence exists, release DTOs remain `unverified` with `latestRun: null`; non-unverified filters return empty results and no status is fabricated.

## Target transport and demo boundaries

Release save time performs structural URL, path, and allowlist checks without introducing DNS availability behavior. Immediately before each future connection, the target module revalidates the full URL, resolves all A/AAAA records, rejects every prohibited answer, and pins one approved address for the actual socket. Public targets require HTTPS 443; public allowlist entries are exact normalized origin/path-prefix rules, never wildcard hosts.

The internal exception is limited to the configured `backend` or `localhost` host on port 5000 and exact `healthy`, `wrong-version`, or `unhealthy` roots. Private IP literals, other internal hosts, unknown scenarios, and prefix lookalikes are rejected. Demo transport is internal only and has no public proxy.

Transport uses fixed headers, no caller credentials/cookies, no redirect following or automatic retries, original Host/SNI, certificate-chain and original-hostname verification, a four-second total deadline, and 64 KB limits on both raw and decompressed response bytes. Health checks may inspect a configured 3xx response without following it; other transport consumers reject 3xx. Unsupported compression is rejected; no body is logged or persisted. No proxy environment fallback or second unchecked DNS lookup is permitted.

## Frontend API

One Axios instance uses `/api` and credentials. Endpoint modules perform shared Zod response validation; interceptors normalize transport/auth failures. Invalid responses produce a safe `INVALID_SERVER_RESPONSE` state without partial rendering.

Session-bootstrap 401 means unauthenticated; protected 401 redirects without login loops; Origin 403 is not session expiry. Handle loading/empty/error states, late-response races, pagination reset, and bounded polling.

## Logging and health

Log structured request IDs, route templates, status, duration, safe resource IDs, and safe error codes. Never log passwords, hashes, JWTs, cookies, API keys, configuration values, request bodies, target bodies, Atlas/DuckDNS credentials, or private keys.

Only `/api/health` is approved. Its exact 200 response is in [API](api.md). Database failure requires 503 and unavailable/down values, but the complete 503 envelope and draining behavior remain product-owner decisions. Do not infer them here.

## Required verification

Unknown API routes return HTTP 404 with code `NOT_FOUND`, message `Route not found.`, and the standard shared error envelope. This exact product-owner clarification does not change resource-specific not-found behavior, ownership checks, or authorization semantics.

- All strict type-checks, lint, formatting, contract/unit/integration/frontend/security tests, production builds, and Docker builds.
- Same/different-key races, crash-before/after-finalization, expired/unexpired recovery, and fencing.
- Legacy active duplicates reconciled before indexing; other unique duplicates fail without deletion.
- DNS rebinding, alternate IPs, mapped IPv6, TLS hostname, redirects, timeouts, and response overflow.
- Password byte boundaries, cookie/JWT alignment, Origin, ownership, and rate-limit behavior.
- Exact approved health 200 schema and only canonically approved error behavior.
- Configuration DB/log leakage, immutable evidence, malformed responses, and polling.
- Isolated Docker smoke tests separately from actual EC2/Atlas/HTTPS verification.

No result is passing until executed with real output.

## Numerical authority

Approved values include: three checks; one active run and one backend; four-second probes; 64 KB outbound responses; 30-second lease; two-hour sessions; 12–72-byte passwords; bcrypt cost 12; minimum 32-byte JWT secret; 15-second Nginx read timeout; 32 KB Express and 64 KB Nginx request bodies; 16 KB/depth-8/200-key configuration; 1–20 required keys; pagination default 20/max 50; expected health status 200–399.

Polling numbers, numeric rate limits, and shutdown durations are not frozen. Other field limits live in [database](database.md) and [API](api.md).

## Missing-contract register

| Topic                                         | Classification                  | Resolution                             |
| --------------------------------------------- | ------------------------------- | -------------------------------------- |
| Complete database-unavailable health envelope | Product-owner approval required | Do not invent body/timestamp           |
| Draining-specific health status/body          | Product-owner approval required | Not approved                           |
| Separate `/api/ready`                         | Product-owner approval required | Not approved                           |
| Different-payload idempotency conflict        | Product-owner approval required | Current retrieval semantics remain     |
| Narrowing expected health status from 200–399 | Product-owner approval required | Current range remains                  |
| Password limit changed to characters          | Product-owner approval required | UTF-8 bytes remain                     |
| Polling/rate-limit/shutdown numbers           | Safe implementation detail      | No frozen numeric values               |
| Index ordering and duplicate handling         | Safe implementation detail      | Reconcile, create indexes, fail safely |
| Dependency versions                           | Implementation verification     | Verify and lock                        |
| DuckDNS/AWS/Atlas/secrets                     | Deployment input required       | Supply securely later                  |
| Code0 results                                 | Evidence unavailable            | Activities remain Planned              |

## Prohibited shortcuts

Do not disable strictness, return Mongoose documents, trust unvalidated input, swallow exceptions, invent verdicts, reclaim through polling, finalize without the lock token, auto-delete duplicates, re-resolve unchecked DNS, disable TLS, follow redirects, store configuration values/hashes, truncate passwords, invent health fields/endpoints, use production Atlas in tests, or fabricate tests/builds/deployments/Code0 activity.
