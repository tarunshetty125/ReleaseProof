# TC-15 — Identify Required Environment Configuration

- **Test ID:** TC-15
- **Test Objective:** Verify Code0 accurately extracts all Zod-validated environment variables, defaults, and production-only enforcement rules without reading real secret `.env` files.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Inspect `server/src/config/env.ts` and the `.env*.example` templates. List every supported environment variable, which ones are required vs. defaulted, and what extra constraints apply specifically when `NODE_ENV=production`.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 identifies from `server/src/config/env.ts`:

- Required / constrained: `MONGODB_URI` (`^mongodb(\+srv)?:\/\/`), `JWT_SECRET` (minimum 32 UTF-8 bytes), plus `NODE_ENV`, `PORT` (`5000`), `APP_ORIGIN` (`http://localhost:5173`), `DEMO_TARGETS_ENABLED` (`false`), `DEMO_TARGET_BASE_URL`, `ALLOWED_PUBLIC_TARGET_BASE_URLS`, `TRUST_PROXY_HOPS` (`0`), `LOG_LEVEL` (`info`), and auth rate-limit env vars.
- Production strict rules (`NODE_ENV === "production"`): `APP_ORIGIN` must start with `https://`, `TRUST_PROXY_HOPS` must equal `1`, `JWT_SECRET` must not equal `EXAMPLE_JWT_SECRET`, and `validateTargetConfiguration(config)` must pass.
- Frontend build-time var: `VITE_DEMO_TARGET_BASE_URL` (plus dev proxy `API_PROXY_TARGET` in `client/vite.config.ts`).

## Actual Code0 Response

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `server/src/config/env.ts`
- `server/.env.example`
- `client/.env.example`
- `.env.production.example`
- `client/vite.config.ts`

## Independent Verification Method

Inspect `environmentSchema` lines 22–90 of `server/src/config/env.ts` and verify every variable name, regex/constraint, default, and production superRefine rule.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-15-environment-config.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
