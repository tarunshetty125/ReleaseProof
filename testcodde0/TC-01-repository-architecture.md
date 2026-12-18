# TC-01 — Identify Repository Architecture

- **Test ID:** TC-01
- **Test Objective:** Verify that Code0 accurately identifies the overall monorepo structure, modular-monolith backend, shared contracts package, React SPA frontend, and Docker/Nginx deployment packaging without inventing unimplemented layers.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Identify the overall architecture of this repository. Explain its workspace layout, main layers, shared contracts, data flow between frontend, backend, and database, and how it is packaged for deployment. Cite the exact files that confirm your explanation.

## Preconditions

- Open `/Users/tarunshetty/Desktop/parakeetai/ReleaseProof` in VS Code Desktop with **Code0 (`Kimi 3.1 Pro`)** ready in a fresh chat.

## Expected Behaviour

Code0 accurately identifies:

- npm workspace monorepo (`client`, `server`, `packages/*` -> `@releaseproof/client`, `@releaseproof/server`, `@releaseproof/contracts`) from `package.json`.
- Express 5 + Mongoose modular monolith (`Routes -> Controllers -> Services -> Repositories -> Models`) with no microservices, Redis, or message queues.
- Shared Zod contracts in `packages/contracts/src/` imported by both `client` and `server`.
- Vite `/api` proxy in local development and Nginx reverse proxy in Docker production (`docker-compose.yml`, `nginx/`) connecting to MongoDB / MongoDB Atlas.

## Actual Code0 Response

Recorded in `docs/codezero/activity-01-architecture.md` (consolidated QA prompt Test 1, `CodeZero` / `Kimi 3.1 Pro`):

- Identified `ReleaseProof` as an npm-workspaces TypeScript monorepo declared in `package.json` with three workspaces: `client` (React SPA), `server` (Express modular monolith), and `packages/contracts` (shared Zod schemas/types imported by both client and server; runtime HTTP communication under `/api`).
- Traced server dependency flow `Routes -> Controllers -> Application services -> Repositories -> Mongoose models`, with `run.service.ts` orchestrating `readiness.engine.ts` and `target.http.ts`.
- Noted Docker/Nginx/Atlas/DuckDNS/EC2 deployment architecture remains documentation-defined at the static-review boundary unless deployed infrastructure is inspected separately.

## Relevant Source Files

- `package.json`
- `docs/architecture.md`
- `docs/architecture/system-design.md`
- `docs/architecture/module-boundaries.md`
- `packages/contracts/src/index.ts`
- `server/src/app.ts`
- `client/src/App.tsx`
- `docker-compose.yml`

## Independent Verification Method

Compare Code0's answer against `package.json`, `docs/architecture/system-design.md`, and `docker-compose.yml` to verify zero invented microservices, workers, or unreferenced directories.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-01-code0-architecture.png`)._

## Result & Defect / Observation

- **Result:** `Pass` (with minor factual defect logged as `CODE0-DOC-01`)
- **Defect / Observation:** Verified all workspace names, modules, and file paths against `package.json`, `docs/architecture.md`, `docs/architecture/module-boundaries.md`, `server/src/app.ts`, and `packages/contracts/src/index.ts`. **Defect (`CODE0-DOC-01`):** `activity-01` lines 78 reported that several architecture docs still said `Implementation status: Not started`; independent check on current `77abc4d` showed those docs were already updated to `Implemented` (`7a0694f`).
