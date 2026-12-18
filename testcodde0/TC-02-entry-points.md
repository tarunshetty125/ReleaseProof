# TC-02 — Identify Application Entry Points

- **Test ID:** TC-02
- **Test Objective:** Verify that Code0 locates and accurately explains all runtime entry points for backend, frontend, and shared contracts.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Identify the exact startup entry points for the backend server, the frontend React application, and the shared contracts package, and explain what happens when each initializes.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 identifies:

- **Backend runtime/startup:** `server/src/server.ts` (`startServer()`, `loadLocalEnvironmentFile()`, `loadEnvironment()`, `connectDatabase()`, `ensureIndexes()`, `recoverInterruptedRuns()`, `app.listen()`, and signal handlers) built via `server/package.json` (`dist/server.js`).
- **Frontend runtime:** `client/index.html` (`<div id="root">` loading `/src/main.tsx`), `client/src/main.tsx` (`createRoot(...).render(<StrictMode><App /></StrictMode>)`, Geist font imports, `index.css`), and `client/src/App.tsx` (`ThemeProvider`, `BrowserRouter`, `AuthProvider`, `AppRoutes`, `ThemedToaster`).
- **Contracts package export:** `packages/contracts/src/index.ts` (main `./dist/index.js`, types `./dist/index.d.ts` per `packages/contracts/package.json`).

## Actual Code0 Response

Recorded in `docs/codezero/activity-01-architecture.md` (`Entry points and dependencies`):

- `client/index.html` selects `/src/main.tsx` (`main.tsx` mounts `<App />` under `StrictMode`; noted `client/src/main.ts` exists separately and is not the HTML-selected entry point).
- `client/src/App.tsx` installs `BrowserRouter`, `AuthProvider`, routes (`client/src/routes/AppRoutes.tsx`), and toast host (`ThemeProvider` also added in UI upgrade).
- `server/src/server.ts` exports `startServer` and runs the executable main-module startup path (`loadLocalEnvironmentFile()` -> `startServer()`), while `server/src/app.ts` composes Express middleware and routers.
- `packages/contracts/src/index.ts` is the public barrel export; `playwright.config.ts`, `e2e/global-setup.ts`, and `client/vite.config.ts` (proxy `/api` -> `http://localhost:5000`) handle E2E and dev runtime wiring.

## Relevant Source Files

- `server/src/server.ts`
- `server/package.json`
- `client/index.html`
- `client/src/main.tsx`
- `client/src/App.tsx`
- `packages/contracts/package.json`
- `packages/contracts/src/index.ts`

## Independent Verification Method

Open each named entry file directly and verify function names (`startServer`, `createApp`, `createRoot`), startup call order (recovery before indexes/listen), and `package.json` scripts match Code0's response.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-02-entry-points.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Verified directly against `client/index.html`, `client/src/main.tsx`, `client/src/main.ts`, `client/src/App.tsx`, `server/src/server.ts` lines 52–164, `server/src/app.ts`, and `packages/contracts/src/index.ts`. Minor note: `ThemeProvider` wraps `BrowserRouter` in the latest `App.tsx`.
