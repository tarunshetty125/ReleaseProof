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

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `client/src/api/axios.ts`
- `client/src/api/contract.ts`
- `client/src/hooks/useAsyncData.ts`
- `client/vite.config.ts`
- `nginx/snippets/proxy-api.conf`

## Independent Verification Method

Inspect `axios.ts`, `contract.ts`, `client/vite.config.ts`, and `nginx/snippets/proxy-api.conf` to verify exact timeouts, headers, and Zod schema parsing behavior.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-18-frontend-backend-comm.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
