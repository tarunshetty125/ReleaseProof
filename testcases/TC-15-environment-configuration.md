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

### Server variables from `server/src/config/env.ts`

Only `MONGODB_URI` has no default. `JWT_SECRET` defaults to an empty string but then fails its 32-byte rule, so a usable secret is also effectively required.

| Variable                             | Default / requirement and observed constraint                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                           | Default `development`; enum `development`, `test`, `production`.                                                                    |
| `PORT`                               | Default `5000`; coerced integer 1–65535.                                                                                            |
| `MONGODB_URI`                        | **Required, no default**; must match `^mongodb(\+srv)?:\/\/`.                                                                       |
| `APP_ORIGIN`                         | Default `http://localhost:5173`; parsed with `z.url()`.                                                                             |
| `JWT_SECRET`                         | Default `""`, then requires at least 32 UTF-8 bytes; effectively required.                                                          |
| `DEMO_TARGETS_ENABLED`               | Default `false`; accepts exactly string `true` or `false`, transformed to boolean.                                                  |
| `DEMO_TARGET_BASE_URL`               | Default `http://backend:5000/internal/demo-targets`; `z.url()`, plus target-policy validation when demo is enabled.                 |
| `ALLOWED_PUBLIC_TARGET_BASE_URLS`    | Default empty string; comma-split, trimmed, empty entries removed, yielding `[]` by default. Each entry is target-policy validated. |
| `TRUST_PROXY_HOPS`                   | Default `0`; coerced integer 0–1.                                                                                                   |
| `LOG_LEVEL`                          | Default `info`; enum `fatal`, `error`, `warn`, `info`, `debug`, `trace`.                                                            |
| `AUTH_REGISTER_RATE_LIMIT_MAX`       | Default `20`; integer 1–1000.                                                                                                       |
| `AUTH_REGISTER_RATE_LIMIT_WINDOW_MS` | Default `3600000`; integer 1000–86400000.                                                                                           |
| `AUTH_LOGIN_RATE_LIMIT_MAX`          | Default `10`; integer 1–1000.                                                                                                       |
| `AUTH_LOGIN_RATE_LIMIT_WINDOW_MS`    | Default `900000`; integer 1000–86400000.                                                                                            |

`environmentSchema.superRefine` also calls `validateTargetConfiguration(config)` in every environment and attaches failures to `ALLOWED_PUBLIC_TARGET_BASE_URLS`.

### Additional production constraints

When `NODE_ENV === "production"`, all three checks apply in addition to the base schema:

1. `APP_ORIGIN` must start with `https://`.
2. `TRUST_PROXY_HOPS` must equal exactly `1`.
3. `JWT_SECRET` must not equal the exported `EXAMPLE_JWT_SECRET` literal `replace-with-a-development-secret-at-least-32-bytes-long`.

Thus the ordinary development defaults for origin/proxy are not valid production values. `loadEnvironment()` throws the Zod parse error; `server/src/server.ts` logs startup failure and sets exit code 1. `loadLocalEnvironmentFile()` loads `.env` only when the file exists.

### Templates and non-server variables

`server/.env.example` shows development values: demo enabled, proxy hops 0, log level debug, local MongoDB, and the four auth-rate settings. `.env.production.example` shows production values including `TRUST_PROXY_HOPS=1`, HTTPS origin, `mongodb+srv://`, and the same numeric rate defaults.

Two client variables are documented in `client/.env.example` and consumed by `client/vite.config.ts`:

- `VITE_DEMO_TARGET_BASE_URL`, defaulting to `http://backend:5000/internal/demo-targets` through Vite `define`.
- `API_PROXY_TARGET`, defaulting to `http://localhost:5000` for the development `/api` proxy.

`RELEASEPROOF_DOMAIN` is deployment configuration rather than an `AppConfig` field: `.env.production.example` supplies the DuckDNS hostname, `docker-compose.yml` defaults it to `localhost`, and Nginx templates use it for `server_name` and certificate paths.

## Relevant Source Files

- `server/src/config/env.ts`
- `server/.env.example`
- `client/.env.example`
- `.env.production.example`
- `client/vite.config.ts`

## Independent Verification Method

Inspect `server/src/config/env.ts` (`lines 8-100`), `server/.env.example`, `.env.production.example`, `client/.env.example`, `client/vite.config.ts` (`lines 8-30`), and `docker-compose.yml` (`lines 45-52`) without reading ignored live `.env` files, verifying every Zod schema field, coerce constraint, default literal, and `NODE_ENV=production` rule.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-15-environment-config.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against `server/src/config/env.ts` and all three `.env*.example` templates:
  - Every single one of the **14** backend environment variables in `environmentSchema` (`lines 22-53`) matches verbatim: required `MONGODB_URI` (`^mongodb(\+srv)?:\/\/`), `JWT_SECRET` (default `""`, refined >= 32 UTF-8 bytes), `NODE_ENV`, `PORT` (`1..65535`, default `5000`), `APP_ORIGIN`, `DEMO_TARGETS_ENABLED` (strict `"true"`/`"false"`, default `false`), `DEMO_TARGET_BASE_URL` (default `http://backend:5000/internal/demo-targets`), `ALLOWED_PUBLIC_TARGET_BASE_URLS` (trimmed CSV array, default `[]`), `TRUST_PROXY_HOPS` (`0..1`, default `0`), `LOG_LEVEL`, and all 4 auth rate-limit fields (`20`/`3600000`, `10`/`900000`, bounds `1..1000` and `1000..86400000`).
  - Confirmed `superRefine` (`lines 54-90`) executes `validateTargetConfiguration(config)` in every environment attaching errors to `ALLOWED_PUBLIC_TARGET_BASE_URLS`, and enforces `APP_ORIGIN.startsWith("https://")`, `TRUST_PROXY_HOPS === 1`, and `JWT_SECRET !== EXAMPLE_JWT_SECRET` specifically when `NODE_ENV === "production"`.
  - Confirmed `client/.env.example`, `vite.config.ts`, `.env.production.example`, and `docker-compose.yml` roles for `VITE_DEMO_TARGET_BASE_URL`, `API_PROXY_TARGET`, and `RELEASEPROOF_DOMAIN` cleanly without accessing any secret runtime environment files.
