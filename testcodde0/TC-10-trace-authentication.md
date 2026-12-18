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

_Blocked — not yet executed in the Code0 VS Code Extension UI._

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

Cross-check JWT issuer/audience/expiry, cookie flags, CSRF header checks, and Axios 401 handler directly in the 8 source files listed above.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-10-trace-authentication.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
