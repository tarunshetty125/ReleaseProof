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

### Backend

The source entry is `server/src/server.ts`; `server/package.json` uses `tsx watch src/server.ts` in development and `node --enable-source-maps dist/server.js` for production startup.

At `server/src/server.ts:151-163`, the main-module guard calls `loadLocalEnvironmentFile()` and then `startServer()`. The environment loader reads `.env` only if it exists. `startServer` (`server.ts:52-149`) then:

1. Parses environment configuration and creates the Pino logger.
2. Connects to MongoDB through `connectDatabase`.
3. Constructs auth, service, release, and run modules.
4. Calls `ensureIndexes()` for auth, service, and release in that order.
5. Calls `recoverInterruptedRuns()` before run `ensureIndexes()`.
6. Builds the Express app with `createApp` and listens on the configured port (`5000` by default).
7. Installs SIGTERM/SIGINT handlers that close HTTP idle connections and disconnect MongoDB. Startup failures log `startup_failed` and set `process.exitCode = 1`.

### Frontend React application

`client/index.html:10-11` provides `#root` and loads `/src/main.tsx`; the separate `client/src/main.ts` is not the HTML entry. `client/src/main.tsx` imports Geist fonts and `index.css`, then calls `createRoot(...).render` with `<App />` inside React `StrictMode`.

`client/src/App.tsx` nests `ThemeProvider` -> `BrowserRouter` -> `AuthProvider` -> `AppRoutes` and `ThemedToaster`. On initialization, `ThemeProvider` reads `releaseproof_theme` from local storage, defaulting to `light`; `AuthProvider` calls `authApi.me()` to restore the session; `AppRoutes` registers public and protected routes. In development, `client/package.json` starts Vite, whose `/api` proxy defaults to `http://localhost:5000` in `client/vite.config.ts`.

### Shared contracts

`packages/contracts/package.json` exposes `dist/index.js` for import and `dist/index.d.ts` for types. Its `build` script cleans and runs `tsc -p tsconfig.build.json`; `dev` runs the TypeScript watcher with `--preserveWatchOutput`. `packages/contracts/src/index.ts` is the public barrel and re-exports `api`, `auth`, `domain`, `primitives`, `release`, `run`, and `service`. Initialization is therefore module re-export, not a server or browser runtime. Root `dev`, `build`, `test`, and `typecheck` scripts build contracts before dependent workspace steps.

## Relevant Source Files

- `server/src/server.ts`
- `server/package.json`
- `client/index.html`
- `client/src/main.tsx`
- `client/src/App.tsx`
- `packages/contracts/package.json`
- `packages/contracts/src/index.ts`

## Independent Verification Method

1. Inspect `server/src/server.ts` and `server/package.json` line-by-line to verify startup initialization ordering, CLI/script commands, error handling, and graceful shutdown signal hooks.
2. Inspect `client/index.html`, `client/src/main.tsx`, `client/src/App.tsx`, and `client/vite.config.ts` to confirm the actual browser mount path and provider tree, verifying the unused `client/src/main.ts` distinction.
3. Inspect `packages/contracts/package.json` and `packages/contracts/src/index.ts` alongside root `package.json` scripts to verify build-first compilation of shared contracts.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-02-entry-points.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across all three workspace entry points:
  - **Backend (`server/src/server.ts` & `server/package.json`):** Scripts match (`tsx watch src/server.ts` for `dev`, `node --enable-source-maps dist/server.js` for `start`). The main-module guard (`lines 151-163`) calls `loadLocalEnvironmentFile()`, catches failures with `startup_failed` + `process.exitCode = 1`, and `startServer` (`lines 52-149`) follows the exact reported order: load env -> create logger -> connect DB -> initialize auth/service/release modules and call `ensureIndexes()` sequentially -> instantiate `runModule` -> run `recoverInterruptedRuns()` **before** `runModule.ensureIndexes()` -> `createApp` -> `app.listen` -> attach `SIGTERM`/`SIGINT` idle-closing shutdown handlers.
  - **Frontend (`client/index.html`, `main.tsx`, `App.tsx`, `vite.config.ts`):** `client/index.html:11-12` mounts `#root` and loads `/src/main.tsx` (explicitly distinguishing it from legacy `client/src/main.ts`). `client/src/main.tsx` loads `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, and `index.css` before rendering `<StrictMode><App /></StrictMode>`. `client/src/App.tsx:14-25` wraps `ThemeProvider` -> `BrowserRouter` -> `AuthProvider` -> `AppRoutes` + `ThemedToaster`, and `client/vite.config.ts` proxies `/api` to `http://localhost:5000`.
  - **Contracts (`packages/contracts`):** `package.json` exposes `main: "./dist/index.js"`, `types: "./dist/index.d.ts"`, and builds before dependent root `dev`/`typecheck`/`test`/`build` workspace commands.
