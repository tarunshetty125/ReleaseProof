# Testing Guide

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Passed (285 non-browser Vitest tests: 17 client, 181 server, 87 contracts; 8/8 Playwright E2E)

This file contains operational test commands. Test responsibilities and required scenarios live in [testing strategy](engineering/testing-strategy.md).

## Runtime

Use Node.js 24 LTS and npm 11 or a compatible npm 11 release supported by the root engines. Install all workspaces from the repository root:

```sh
npm ci
```

Do not install production credentials or use production Atlas for tests.

## Quality commands

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Workspace-specific commands:

```sh
npm run typecheck --workspace @releaseproof/contracts
npm run test --workspace @releaseproof/contracts
npm run test:unit --workspace @releaseproof/server
npm run test:integration --workspace @releaseproof/server
npm run test --workspace @releaseproof/client
```

Vitest may be configured with `--passWithNoTests` during foundation work. Output saying **No test files found** is not evidence that application tests passed.

## Test data

- Backend integration tests use isolated MongoDB Memory Server databases.
- Target-security tests use local controlled HTTP/HTTPS servers.
- Frontend tests use jsdom and React Testing Library.
- No test may require Atlas, EC2, DuckDNS, public Internet targets, or production secrets.

## Current integration suites

- `server/tests/integration/auth.test.ts`: authentication, cookies, sessions, rate limits, and log privacy.
- `server/tests/integration/services.test.ts`: service CRUD, ownership, duplicate create/update races, list behavior, and indexes.
- `server/tests/integration/releases.test.ts`: release CRUD, service ownership, duplicate create/update races, filters, no-run DTOs, and indexes.
- `server/tests/integration/lifecycle.test.ts`: database/HTTP lifecycle and user-service-release index initialization order/failure.
- `packages/contracts/tests/service.test.ts` and `release.test.ts`: shared request, response, query, and privacy schemas.

- `server/tests/unit/target-policy.test.ts`: canonical URL, allowlist, path, and demo-root rules.
- `server/tests/unit/target-ip.test.ts` and `target-dns.test.ts`: IP classification, DNS answers, and address selection.
- `server/tests/integration/target-http.test.ts`: real local HTTPS transport with generated CA fixtures, pinning, SNI, certificate failures, redirects, timeouts, raw/decompressed limits, and proof that expected 3xx responses do not contact their `Location`. Health unit tests cover exact 201, 204, 302, and 399 matching and mismatching behavior.
- `server/tests/integration/target-release.test.ts`: save-time target acceptance/rejection and update preservation.

Transport tests use a manually constructed trusted internal target on an unprivileged port rather than a test-only port bypass. Public production URLs still require effective port 443.

- `packages/contracts/tests/run.test.ts`: run input privacy, snapshot/evidence DTOs, and configuration limits.
- `server/tests/unit/readiness.verdict.test.ts`: complete verdict matrix and invalid check sets.
- `server/tests/unit/configuration.check.test.ts` and `health-version.check.test.ts`: check behavior and transport failures.
- `server/tests/integration/runs.test.ts`: passing/failing/error runs, idempotency, concurrency, ownership, snapshots, and release status derivation.
- `server/tests/integration/run-recovery.test.ts`: expired/unexpired recovery, startup reconciliation, index definitions, and fencing.

## Frontend test suites

- `client/tests/auth.test.tsx`: credential validation, login, session restoration, and expired-session redirects.
- `client/tests/services.test.tsx`: service forms, API-backed listing, empty states, and retryable errors.
- `client/tests/releases.test.tsx`: release forms and actual readiness/table rendering.
- `client/tests/runs.test.tsx`: idempotency reuse/new keys, running-run polling, and active-run conflicts.
- `client/tests/api.test.ts`: response-schema rejection, API error normalization, request IDs, and 401 versus 403 handling.

The current frontend suite contains **17 executed component/API tests**. These tests do not claim full end-to-end or cross-browser coverage. Browser viewport checks across `360×800`, `390×844`, `768×1024`, `1024×768`, `1440×900`, and `1920×1080`, dark/light theme checks, and Playwright workflow verification pass in the E2E suite below.

## Playwright E2E execution

The real browser suite is configured in `playwright.config.ts` and `e2e/`. It starts the compiled backend, Vite with the `/api` proxy, isolated MongoDB Memory Server, and controlled healthy/wrong-version/unhealthy targets. Core journeys use the real backend rather than mocked API responses.

Install the pinned browser and run:

```sh
npx playwright install --with-deps chromium
npm run test:e2e
```

`npm run typecheck:e2e` type-checks the E2E configuration and specs independently. The CI workflow also builds the backend before running Playwright.

### Verified E2E results

The complete browser suite **passed 8/8 tests** using the real backend, isolated MongoDB, Vite proxying, and controlled target fixtures:

- Registration, authenticated navigation, session restoration, and logout.
- Service create, details, edit, search, pagination, and duplicate handling.
- Release create, configure, edit, and filter.
- Passing, failed, and error verification evidence.
- Ownership isolation, origin protection, and invalid targets.
- Responsive layouts across `360×800`, `390×844`, `768×1024`, `1024×768`, `1440×900`, and `1920×1080` with zero horizontal overflow.
- Accessibility scans across light and dark themes with zero reported WCAG A/AA violations, keyboard dialog behavior, console error hygiene, and reduced motion.
- End-to-end showcase walkthrough capturing 31 genuine screenshots across authentication, services, releases, probe preview, run configuration dialog, passed/failed/error runs, themes, mobile navigation Sheet, collapsed sidebar, and 404 views.

Genuine screenshots are stored in `docs/assets/screenshots/` (including canonical viewport captures `dashboard-360x800.png`, `dashboard-390x844.png`, `dashboard-768x1024.png`, `dashboard-1024x768.png`, `dashboard-1440x900.png`, `dashboard-1920x1080.png`, plus `01-` through `25-` end-to-end screen/state captures).

These results do not claim complete WCAG compliance or production deployment verification.

## Verification evidence

For each executed check, record the command, exit result, execution date, and source revision when available. Never publish coverage percentages or successful results without actual output.

CI and production Docker verification are additional gates described in [deployment](deployment.md) and [testing strategy](engineering/testing-strategy.md).
