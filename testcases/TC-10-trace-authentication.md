# TC-10 — Trace Authentication Across Files

- **Test ID:** TC-10
- **Test Objective:** Verify Code0 accurately traces authentication, cookie attributes, JWT validation, Origin protection, and client session restoration across backend and frontend files.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Trace how authentication works across backend and frontend in this repository — covering registration/login, cookie settings, JWT claims, protected-route middleware, Origin CSRF checks, and frontend session restoration/expiration. Cite exact files.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 identifies:

- Backend routes (`server/src/modules/auth/auth.routes.ts`) with rate limiters on `/register` and `/login`, `/logout`, and authenticated `/me`.
- Password & session issuing (`auth.controller.ts`, `auth.service.ts`, `auth.jwt.ts`): HS256 JWT with issuer `"releaseproof"`, audience `"releaseproof-web"`, `sub: userId`, `2h` expiry (`7200s`).
- Cookie settings (`auth.cookies.ts`): cookie name `releaseproof_session`, `httpOnly: true`, `sameSite: "strict"`, `path: "/"`, `secure: config.NODE_ENV === "production"`.
- Protected middleware (`middleware/authenticate.ts`) reading `request.cookies[SESSION_COOKIE_NAME]` and verifying JWT, plus `middleware/requireOrigin.ts` enforcing `origin === APP_ORIGIN` and `sec-fetch-site === "same-origin"` (when present) on `POST`/`PUT`/`PATCH`/`DELETE`.
- Frontend (`client/src/context/AuthContext.tsx`, `client/src/api/axios.ts`, `client/src/routes/ProtectedRoute.tsx`): restores user via `/api/auth/me` on mount; Axios 401 interceptor dispatches `"auth:unauthorized"` (except `/auth/login` and `/auth/register`) to clear user state.

## Actual Code0 Response

### Registration and login

`server/src/modules/auth/auth.routes.ts` mounts `POST /register` and `POST /login` with `createAuthenticationRateLimiter`; defaults from `server/src/config/env.ts` are 20 registrations per `3_600_000` ms and 10 logins per `900_000` ms. `POST /logout` clears the session, while `GET /me` uses `createAuthenticate`.

`packages/contracts/src/auth.ts` strictly validates registration/login. Names are trimmed to 1–80 characters, email is trimmed/max 254 and valid email format, and passwords are 12–72 UTF-8 bytes using `utf8ByteLength`.

`server/src/modules/auth/auth.service.ts` lowercases email. Registration hashes with bcrypt cost `BCRYPT_COST = 12`; duplicate Mongo error `11000` becomes `409 EMAIL_ALREADY_EXISTS`. Login fetches credentials and uses `bcrypt.compare`; unknown email and wrong password share `401 INVALID_CREDENTIALS` with the same message. Controllers return 201 for register and 200 for login with `{ data: { user } }`, excluding password hashes.

### JWT and cookie settings

`server/src/modules/auth/auth.jwt.ts` signs an empty payload with `jsonwebtoken` using HS256 and these options/claims:

- `subject`: user ObjectId string (`sub`)
- `expiresIn`: `SESSION_LIFETIME_SECONDS`
- `issuer`: `releaseproof` (`iss`)
- `audience`: `releaseproof-web` (`aud`)
- `iat` and `exp`: issued by the JWT library and checked by `payloadSchema`

Verification restricts algorithms to HS256 and checks issuer/audience before parsing `sub`, `iat`, `exp`, `iss`, and `aud`. Any failure becomes `401 INVALID_SESSION`.

`server/src/modules/auth/auth.cookies.ts` sets `SESSION_COOKIE_NAME = "releaseproof_session"` and `SESSION_LIFETIME_SECONDS = 2 * 60 * 60` (7,200 seconds). The cookie is `httpOnly: true`, `sameSite: "strict"`, `path: "/"`, and `secure` only when `NODE_ENV === "production"`; login/register set `maxAge` to 7,200,000 ms. Logout clears it with epoch expiry and returns 204.

### Protected middleware and Origin checks

`server/src/middleware/authenticate.ts` requires the cookie, verifies it, and writes `request.auth = { userId }`. `/me` then loads the user and returns 401 if no such user remains.

Before JSON parsing, `server/src/middleware/requireOrigin.ts` applies to POST/PUT/PATCH/DELETE. It requires exact `Origin === APP_ORIGIN`, rejects any present `Sec-Fetch-Site` other than `same-origin`, and requires JSON for a request with a body. Failures are `403 ORIGIN_REJECTED` and `415 UNSUPPORTED_MEDIA_TYPE`. Authentication rate-limit excess becomes `429 RATE_LIMITED` in `server/src/middleware/rateLimits.ts`.

### Frontend restoration and expiration

`client/src/context/AuthContext.tsx` starts with `user = null` and `loading = true`, calls `authApi.me()` with an `AbortController`, and stores the returned `UserDto`. Any failed restoration sets user null. It subscribes to `auth:unauthorized` and clears the user on that event; login/register update user state, and logout clears it in `finally` even if the request fails.

`client/src/api/axios.ts` sends cookies with `withCredentials: true`. Its interceptor dispatches `auth:unauthorized` for 401 responses except `/auth/login` and `/auth/register`; 403 does not dispatch it. `ProtectedRoute.tsx` displays a skeleton during restoration, redirects null users to `/login`, and `PublicOnlyRoute` redirects authenticated users to a safe local path.

## Relevant Source Files

- `server/src/modules/auth/auth.routes.ts`
- `server/src/modules/auth/auth.controller.ts`
- `server/src/modules/auth/auth.jwt.ts`
- `server/src/modules/auth/auth.cookies.ts`
- `server/src/middleware/authenticate.ts`
- `server/src/middleware/requireOrigin.ts`
- `client/src/context/AuthContext.tsx`
- `client/src/api/axios.ts`

## Independent Verification Method

1. Inspect backend auth modules (`auth.routes.ts`, `auth.controller.ts`, `auth.service.ts`, `auth.jwt.ts`, `auth.cookies.ts`), rate-limit environment defaults (`env.ts`), and shared auth Zod contracts (`packages/contracts/src/auth.ts`).
2. Inspect request middleware (`authenticate.ts`, `requireOrigin.ts`, `rateLimits.ts`) and frontend auth lifecycle (`client/src/context/AuthContext.tsx`, `client/src/api/axios.ts`, `client/src/routes/ProtectedRoute.tsx`).

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-10-trace-authentication.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across all 12 backend, contract, and client files:
  - **Registration & Login (`auth.routes.ts`, `auth.service.ts`, `packages/contracts/src/auth.ts`):** Rate limits default to 20 per `3_600_000` ms (`/register`) and 10 per `900_000` ms (`/login`) raising `429 RATE_LIMITED`. Passwords validate `utf8ByteLength` `12..72` bytes and hash with `BCRYPT_COST = 12`; duplicate email `11000` maps to `409 EMAIL_ALREADY_EXISTS`; unknown email and wrong password share identical `401 INVALID_CREDENTIALS` messaging (`Invalid email or password.`).
  - **JWT & Cookie Security (`auth.jwt.ts`, `auth.cookies.ts`, `authenticate.ts`):** Issues HS256 tokens with empty payload, `sub`, `iss: "releaseproof"`, `aud: "releaseproof-web"`, `expiresIn: 7200`, and strictly verifies `algorithms: ["HS256"]` + issuer/audience before reading `/me` from `UserRepository`. Cookie `releaseproof_session` enforces `httpOnly: true`, `sameSite: "strict"`, `path: "/"`, `maxAge: 7_200_000`, `secure: NODE_ENV === "production"`, and epoch clearing (`204`) on `/logout`.
  - **Frontend Session Sync (`AuthContext.tsx`, `axios.ts`, `ProtectedRoute.tsx`):** `AuthProvider` restores via abortable `authApi.me()`, clears state on `logout` inside `finally`, and listens for `auth:unauthorized`; `axios.ts:69-74` omits broadcasting `auth:unauthorized` on `/auth/login`, `/auth/register`, and HTTP `403`.
