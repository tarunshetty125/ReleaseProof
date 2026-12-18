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

ReleaseProof is an npm-workspaces TypeScript monorepo. `package.json:6-13` declares `client`, `server`, and `packages/*` workspaces and requires Node `>=24 <25` plus npm `>=11 <12`.

### Main layers and data flow

- **Shared contracts:** `packages/contracts/package.json` publishes `./dist/index.js` and `./dist/index.d.ts`; `packages/contracts/src/index.ts` re-exports API, auth, domain, primitives, release, run, and service schemas/types. Client and server both declare `@releaseproof/contracts: "*"`. Zod schemas validate transport data on both sides.
- **Frontend:** `client/index.html` loads `client/src/main.tsx`, which mounts the React application. `client/src/App.tsx` composes theme, router, authentication, routes, and toaster. API modules under `client/src/api/` use Axios with `baseURL: "/api"` and validate responses with shared schemas.
- **Backend:** `server/src/app.ts` creates one Express modular monolith. The usual path is route -> controller -> application service -> repository -> Mongoose model. `server/src/modules/run/run.service.ts` additionally calls the readiness engine; the readiness/target modules perform checks and outbound target requests without persisting data.
- **Database:** `server/src/config/database.ts` creates a Mongoose connection with `bufferCommands: false` and `autoIndex: false`. Repositories in `server/src/modules/*/` query MongoDB with owner scopes; run finalization uses atomic conditional updates.

A run's concrete data path is React configuration JSON -> `{ configuration }` plus `Idempotency-Key` -> Express validation -> owner-scoped release lookup -> running-run document -> health/version/configuration results -> verdict and atomic completion -> `RunDto` -> schema-validated React evidence rendering.

### Packaging and deployment

`server/Dockerfile` builds contracts and server in Node 24, installs production-only dependencies in a separate stage, then runs as non-root `node` with `node --enable-source-maps server/dist/server.js`. `client/Dockerfile` builds contracts and client, deletes `.map` files, and serves `client/dist` through `nginx:1.27-alpine`.

`docker-compose.yml` defines `backend`, `frontend`, and a profile-gated `certbot` service. Backend is exposed only internally on port `5000`, with a read-only root filesystem, `/tmp` tmpfs, all capabilities dropped, and a 15-second stop grace period. Frontend publishes host ports `80` and `443` and waits for a healthy backend. There is no MongoDB container in this production Compose file; `MONGODB_URI` supplies the external database connection.

Nginx serves the SPA from `/usr/share/nginx/html` (`nginx/snippets/app-routes.conf`), returns `404` for `/internal`, dotfiles except `.well-known`, and `.map` requests, and proxies `/api/` to `http://backend:5000` (`nginx/snippets/proxy-api.conf`). The HTTPS template enables TLS 1.2/1.3 on port `443` and redirects ordinary HTTP traffic to HTTPS. These are verified packaging/configuration files; this static inspection does not independently verify a live deployment.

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

1. Inspect root `package.json` to confirm workspace declarations, Node/npm engine bounds, and orchestration scripts.
2. Inspect `packages/contracts/package.json` and `packages/contracts/src/index.ts` to confirm shared export boundaries across backend and frontend.
3. Inspect `server/src/app.ts`, `server/src/config/database.ts`, `client/src/App.tsx`, `docker-compose.yml`, Dockerfiles, and Nginx snippets to verify zero invented microservices, workers, caches, or directories.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-01-code0-architecture.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified word-for-word against the repository source and deployment definitions:
  - Root `package.json:6-13` declares workspaces `["client", "server", "packages/*"]` with engines `node: ">=24 <25"` and `npm: ">=11 <12"`.
  - Shared Zod contracts in `packages/contracts/src/index.ts` build cleanly to `./dist/index.js` and `./dist/index.d.ts` and are referenced as `"*"` workspace dependencies by both `server/package.json` and `client/package.json`.
  - Backend wiring in `server/src/app.ts` and `server/src/config/database.ts` (`bufferCommands: false`, `autoIndex: false`) matches a single Express modular monolith with owner-scoped Mongoose persistence and zero unapproved queues, cron workers, or Redis caches.
  - Multi-stage builds in `server/Dockerfile` (non-root `USER node`, `prod-deps` omit-dev stage) and `client/Dockerfile` (`*.map` stripping into `nginx:1.27-alpine`), internal-only backend exposure on `5000`, read-only container filesystem (`/tmp` tmpfs, `cap_drop: ALL`), profile-gated `certbot`, external `MONGODB_URI`, and Nginx `/internal` + dotfile + `.map` 404 protections (`nginx/snippets/app-routes.conf`, `nginx/snippets/proxy-api.conf`) all match verbatim.
  - Historical note: an earlier revision-metadata discrepancy (`CODE0-DOC-01` where Code0 carried over an outdated `Implementation status: Not started` claim in `docs/codezero/activity-01-architecture.md`) was caught during audit and is recorded in [BUG-REPORTS.md](./BUG-REPORTS.md).
