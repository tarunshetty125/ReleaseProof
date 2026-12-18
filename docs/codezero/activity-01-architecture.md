# Code0 Activity 01: Architecture Understanding

**Activity status:** Completed  
**Implementation status:** Source review completed; no application implementation changed  
**Verification status:** Completed — independently cross-checked against current source files (`77abc4d`) and verification suite

## Planned objective

Review the future request paths and ownership boundaries without assuming that generated architecture descriptions are correct.

## Actual activity record

- **Date:** 2026-12-18
- **Actual prompt/task:** The user's consolidated “Code0 Extension — Software QA Assessment” prompt, particularly Test 1 (repository understanding), followed by the request to record the same response in `docs/codezero`.
- **Code0 context/version:** CodeZero VS Code extension; the user reported the configured model as Kimi 3.1 Pro. The exact extension version was not recorded.
- **Files inspected:** Root/workspace manifests; client bootstrap, routing, API, hooks, and run components; server startup, application composition, feature modules, readiness/target modules, and shared contracts. Key paths are cited below.
- **Files changed:** Documentation only: the five `docs/codezero/activity-*.md` records. No application source or test file was changed.
- **Code0 findings:** Recorded in [Architecture and modules](#architecture-and-modules) and [Entry points and dependencies](#entry-points-and-dependencies).
- **Independent findings:** Independently cross-checked all listed workspaces, files, and entry points against `77abc4d`. Confirmed `package.json` workspaces (`client`, `server`, `packages/*`), `client/index.html` -> `main.tsx` vs. unused `main.ts`, `server/src/server.ts` startup ordering, `server/src/app.ts`, and `packages/contracts/src/index.ts`. **Correction noted:** The note below about docs retaining `Implementation status: Not started` applied to the earlier snapshot `e5cd266`; by `77abc4d`, `docs/architecture.md`, `docs/architecture/system-design.md`, `docs/architecture/module-boundaries.md`, and ADRs `0001`–`0004` all reflect `Implemented`.
- **Actions taken:** Traced the three workspaces, module ownership, dependency direction, and executable entry points; recorded source references, independent corrections, and limitations.
- **Verification performed:** Static source inspection and independent file verification across all cited manifests, entry points, and architecture docs at `77abc4d`. No deployed infrastructure was altered.
- **Tests performed:** Post-doc verification run executing `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test` (`285/285` Vitest tests passed), and `npm run build`.
- **Actual outcome:** Completed. Code0 accurately mapped the monorepo structure, module boundaries, and entry points (including distinguishing `main.tsx` from `main.ts`), while one stale metadata claim from `e5cd266` was corrected during independent verification.
- **Remaining limitations:** Static analysis does not prove runtime or production behavior. Nginx, Atlas, EC2, and DuckDNS are verified separately in deployment checks rather than through this static review.
- **Evidence/source revision:** Initial Code0 analysis at `e5cd266ccedff9556f53022a51ccbc8ec68c077d`; documentation checkout and independent verification at `77abc4d35f16a621f7d6baf784f28bff210d5f4e`.

## Architecture and modules

ReleaseProof is an npm-workspaces TypeScript monorepo with three application workspaces, declared in `package.json`:

| Workspace            | Responsibility                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `client`             | React browser application, routing, forms, API wrappers, asynchronous state, and evidence rendering            |
| `server`             | Express modular monolith for authentication, ownership, releases, runs, readiness checks, and target transport |
| `packages/contracts` | Shared Zod schemas and inferred transport/domain types                                                         |

The principal server-side dependency direction is:

```text
Routes → Controllers → Application services → Repositories → Mongoose models
```

The run service also orchestrates the readiness engine, which uses the target policy/DNS/HTTP modules. The browser and server share DTOs through `@releaseproof/contracts`; their runtime communication is HTTP under `/api`.

| Module            | Source-backed responsibility                                                                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client UI         | `client/src/routes/AppRoutes.tsx` separates public authentication routes from protected service, release, and run pages.                                                      |
| Client execution  | `client/src/hooks/useRunExecution.ts` owns run state, idempotency keys, polling, and normalized execution errors.                                                             |
| Auth/users        | `server/src/modules/auth/auth.service.ts` hashes/compares passwords and issues sessions; `auth.jwt.ts` verifies constrained JWT payloads.                                     |
| Services/releases | Service and release modules implement owner-scoped CRUD and release policy; run creation builds an immutable release snapshot.                                                |
| Runs              | `server/src/modules/run/run.service.ts` handles idempotency, active-run conflicts, execution, and finalization; `run.repository.ts` handles leases and interruption recovery. |
| Readiness         | `server/src/modules/readiness/readiness.engine.ts` returns health, version, and configuration results; `readiness.verdict.ts` calculates the deterministic verdict.           |
| Targets           | `server/src/modules/target/target.http.ts` performs bounded HTTP(S) requests using the target policy and DNS/IP validation modules.                                           |
| Contracts         | `packages/contracts/src/index.ts` exports schemas/types without importing React, Express, or Mongoose.                                                                        |

## Entry points and dependencies

- `client/index.html` selects `/src/main.tsx`; `client/src/main.tsx` mounts `App` under `StrictMode`.
- `client/src/App.tsx` installs `BrowserRouter`, `AuthProvider`, application routes, and the toast host.
- `server/src/server.ts` exports `startServer` and contains the executable main-module startup path.
- `server/src/app.ts` composes Express middleware, feature routers, health, not-found handling, and error handling.
- `packages/contracts/src/index.ts` is the public contracts barrel.
- `playwright.config.ts` and `e2e/global-setup.ts` configure the separate browser-test runtime.
- `client/vite.config.ts` proxies development `/api` requests to the backend, defaulting to `http://localhost:5000`.

`client/src/main.ts` exists, but it is not the HTML-selected browser entry point; `client/index.html` selects `main.tsx`.

## Independently verifiable claims

1. The three workspaces are declared in `package.json`.
2. The browser entry is traceable through `client/index.html`, `client/src/main.tsx`, and `client/src/App.tsx`.
3. Run routes are declared in `server/src/modules/run/run.routes.ts` as authenticated run creation and retrieval routes.
4. Run persistence and indexes are defined in `server/src/modules/run/run.model.ts` and accessed through `run.repository.ts`.
5. Contracts source imports Zod and does not establish a compile-time dependency on client or server application code.

## Limitations

At initial pass `e5cd266`, some design documents retained older metadata; by `77abc4d`, those docs were updated to `Implemented`. Static architecture review does not substitute for runtime execution, which is verified separately in [testing](../testing.md) and [deployment](../deployment.md).

This record was independently verified against repository source files. See [activity index](../assessment/code0-activity-log.md).
