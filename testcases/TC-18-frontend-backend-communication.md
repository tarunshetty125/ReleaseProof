# TC-18 — Trace Frontend-to-Backend Communication

- **Test ID:** TC-18
- **Test Objective:** Verify Code0 explains how the React SPA communicates with Express in both development (Vite proxy) and production (Nginx proxy), including credentials, timeouts, and shared Zod runtime validation.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Explain how frontend-to-backend HTTP communication works across `client/src/api/`, Vite dev configuration, and Nginx production configuration. Cover cookies/credentials, timeouts, runtime schema validation, and request cancellation.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 explains:

- `client/src/api/axios.ts`: Axios instance with `baseURL: "/api"`, `withCredentials: true`, `timeout: 10_000`, `Content-Type: application/json`, 401 event broadcast (`auth:unauthorized`), and error normalization.
- `client/src/api/contract.ts`: `parseWithSchema(...)` validates every backend JSON response against shared `@releaseproof/contracts` Zod schemas before returning data to UI components; `requestConfig(signal)` wires `AbortSignal`.
- Local development proxy (`client/vite.config.ts`): forwards `/api` to `API_PROXY_TARGET ?? "http://localhost:5000"` (`changeOrigin: true`).
- Production Nginx proxy (`nginx/snippets/proxy-api.conf`): proxies `location ^~ /api/` to `http://backend:5000` with `client_max_body_size 64k`, `5s`/`15s` timeouts, forwarding `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-Id`.

## Actual Code0 Response

### Browser API layer

`client/src/api/axios.ts` creates one Axios instance with:

- `baseURL: "/api"`
- `withCredentials: true`, so the same-origin session cookie is included
- `timeout: 10_000` ms
- `Content-Type: application/json`

Auth, service, release, and run API modules build relative URLs on that instance. Successful responses are checked with shared Zod schemas through `parseWithSchema` in `client/src/api/contract.ts`; invalid payloads become `INVALID_SERVER_RESPONSE`, and wrappers unwrap typed shapes such as `data.user`, `data.release`, or `data.run`.

`requestConfig(signal?)` forwards an optional `AbortSignal`. `useAsyncData` aborts previous/unmounted page loads and ignores stale generations. `getRun` and `authApi.me` accept signals. Not every operation is cancellable: `createRun` has no signal parameter, and `useRunExecution` calls polling `getRun(result.id)` without one.

The response interceptor normalizes errors through `normalizeApiError`, preserves server code/message/details/request ID where present, and emits `auth:unauthorized` only for non-login/register 401 responses. Cancellations, other Axios failures, and non-Axios values become `REQUEST_CANCELLED`, `NETWORK_ERROR`, and `UNKNOWN_ERROR` respectively.

### Vite development transport

`client/vite.config.ts:22-29` proxies `/api` to `API_PROXY_TARGET` or `http://localhost:5000`, with `changeOrigin: true` and `secure: false`. `loadEnv` reads `VITE_` and `API_` prefixes. `VITE_DEMO_TARGET_BASE_URL` is compiled with a default of `http://backend:5000/internal/demo-targets`. The browser continues to call same-origin `/api`; Vite forwards it to Express.

### Nginx production transport

`client/Dockerfile` places the compiled SPA in `/usr/share/nginx/html`. `nginx/snippets/app-routes.conf` uses `try_files $uri $uri/ /index.html` for SPA routes, returns 404 for `/internal`, dotfiles except `.well-known`, and `.map` requests, and applies immutable caching to `/assets/` but `no-store` to index/other pages.

`nginx/snippets/proxy-api.conf` proxies `^~ /api/` to `http://backend:5000` using Docker resolver `127.0.0.11` (`valid=10s`, `ipv6=off`). Observed limits/timeouts are:

- `client_max_body_size 64k`
- `proxy_connect_timeout 5s`
- `proxy_send_timeout 15s`
- `proxy_read_timeout 15s`

It forwards `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and incoming `X-Request-Id`, and hides upstream HSTS so the outer Nginx TLS policy owns that header. `docker-compose.yml` only exposes backend port 5000 internally; frontend publishes 80/443. The HTTPS template enables TLS 1.2/1.3 and HTTP-to-HTTPS redirect, while the HTTP bootstrap template permits ACME challenges.

Same-origin `/api` URLs plus `withCredentials` let cookies flow through this proxy. Production `APP_ORIGIN` remains the exact public HTTPS origin, and `TRUST_PROXY_HOPS=1` matches the single Nginx hop enforced by `server/src/config/env.ts`.

## Relevant Source Files

- `client/src/api/axios.ts`
- `client/src/api/contract.ts`
- `client/src/hooks/useAsyncData.ts`
- `client/vite.config.ts`
- `nginx/snippets/proxy-api.conf`

## Independent Verification Method

Inspect `client/src/api/axios.ts`, `client/src/api/contract.ts`, `client/src/api/runs.api.ts`, `client/src/hooks/useAsyncData.ts`, `client/src/hooks/useRunExecution.ts`, `client/vite.config.ts` (`lines 8-30`), `client/Dockerfile`, `nginx/snippets/app-routes.conf`, `nginx/snippets/proxy-api.conf`, `nginx/templates/https.conf.template`, and `docker-compose.yml` to verify proxy paths, credentials, timeouts, header forwarding, cancellation scope, and Zod runtime parsing.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-18-frontend-backend-comm.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across browser, Vite development, and Nginx production proxy boundaries:
  - **Browser Client (`axios.ts`, `contract.ts`, `runs.api.ts`):** Axios sets `baseURL: "/api"`, `withCredentials: true`, `timeout: 10_000`, and `Content-Type: application/json`; `parseWithSchema` enforces strict runtime Zod checks raising `INVALID_SERVER_RESPONSE` on shape mismatch. Accurately observed cancellation limits: `useAsyncData`, `getRun`, and `authApi.me` accept `AbortSignal`, whereas `createRun` and `useRunExecution`'s `getRun(result.id)` polling loop omit signals (`useRunExecution.ts:30`).
  - **Development & Production Transport (`vite.config.ts`, `nginx/`, `docker-compose.yml`):** Vite proxies `/api` to `API_PROXY_TARGET ?? "http://localhost:5000"` with `changeOrigin: true` and `secure: false`. Nginx serves static SPA assets via `app-routes.conf` (blocking `/internal`, dotfiles except `.well-known`, and `.map` files with `404`), proxies `^~ /api/` via `proxy-api.conf` using resolver `127.0.0.11` (`valid=10s`, `ipv6=off`), `client_max_body_size 64k`, `5s`/`15s` proxy timeouts, forwarded `Host`/`X-Real-IP`/`X-Forwarded-For`/`X-Forwarded-Proto`/`X-Request-Id`, and `proxy_hide_header Strict-Transport-Security`, matching `TRUST_PROXY_HOPS=1`.
