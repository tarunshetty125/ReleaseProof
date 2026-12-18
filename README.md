# ReleaseProof

**Evidence before exposure.**

ReleaseProof is a full-stack TypeScript **MERN** (`MongoDB`, `Express.js`, `React.js`, `Node.js`) Release Readiness & Verification Platform. Teams register services, define explicit deployment target contracts (`baseUrl`, health endpoint, version endpoint, expected semantic version, and required configuration keys), run SSRF-hardened verification checks, and review deterministic pass/fail/error evidence before exposing production traffic.

- **Public GitHub Repository:** <https://github.com/tarunshetty125/ReleaseProof>
- **Live Production Demo (HTTPS):** <https://releaseproofcode0.duckdns.org>

---

## Key Features & Workflows

- **Authenticated User Ownership & CSRF Protection:** Cookie-based HTTP-only JWT authentication (`register`, `login`, `logout`, `me`), strict per-user resource ownership (`404` on cross-tenant access), exact `Origin` validation on state-changing requests, and rate-limited auth endpoints.
- **Services Management:** Create, search, sort, paginate, inspect, and update owned services with linked release visibility.
- **Releases & Target Endpoint Contracts:** Configure per-environment (`development`, `staging`, `production`) release contracts, expected HTTP health codes (`200–399`), expected semantic version fields, and required non-secret runtime configuration keys.
- **SSRF-Hardened Target Transport:** Validates target URLs against explicit allowlists, resolves DNS while rejecting private/loopback/link-local/reserved IP ranges, pins resolved IPs, enforces strict HTTPS + port `443` in public production targets, blocks redirects, and caps probe timeouts (`4s`) and response bodies (`64 KB`).
- **Deterministic Readiness Engine & Run Lifecycle:**
  - Executes **Health**, **Version**, and **Required Configuration** checks without persisting secrets or raw response payloads.
  - Enforces a deterministic verdict matrix (`passed`, `failed`, or `error` — zero AI scoring or overrides).
  - Guarantees atomic single-active-run locking per release, UUID idempotency (`201`/`200`/`202`/`409`), 30-second execution leases, startup crash recovery, and immutable historical run snapshots.
- **Polished Engineering Dashboard:** Built with React 19, Tailwind CSS v4, shadcn/ui, Lucide icons, and Sonner toasts, featuring light & dark themes, collapsible desktop navigation, mobile `Sheet` drawer navigation, real API readiness distribution metrics, tabbed target/probe contract views, and accessible keyboard dialogs.

---

## Technology Stack

| Layer                | Technologies                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Database**         | MongoDB, Mongoose (`releaseproof_prod` on MongoDB Atlas in production; `mongodb-memory-server` in tests)                                                        |
| **Backend**          | Node.js 24 LTS, Express.js 5, TypeScript 6 (strict mode), Zod, Pino, Helmet, `express-rate-limit`                                                               |
| **Frontend**         | React 19, Vite 8, TypeScript 6, Tailwind CSS 4, shadcn/ui primitives (Radix Dialog, DropdownMenu, Tooltip, Slot), Lucide React, React Router DOM, Axios, Sonner |
| **Shared Contracts** | `@releaseproof/contracts` npm workspace sharing Zod request, DTO, and error schemas across client and server                                                    |
| **Testing & QA**     | Vitest, React Testing Library, Supertest, Playwright (Chromium), `@axe-core/playwright`, ESLint, Prettier                                                       |
| **Deployment**       | Docker, Docker Compose, Nginx reverse proxy (`1.27-alpine`), AWS EC2 (Ubuntu), DuckDNS, Let's Encrypt Certbot                                                   |

---

## Application Architecture

ReleaseProof is organized as a modular-monolith npm workspace monorepo (`client`, `server`, `packages/contracts`):

```text
Browser (React 19 + shadcn/ui + Tailwind CSS v4)
      │  HTTPS / REST + HTTP-only JWT cookie + Origin header
      ▼
Nginx Reverse Proxy (client container · TLS 1.2/1.3 · /internal denied 404)
      │  HTTP (/api/*)
      ▼
Express Modular Monolith (server container · Node 24 non-root)
  ├── auth & user modules        (bcrypt + HS256 cookies)
  ├── service & release modules  (owner-scoped CRUD + target contract binding)
  ├── target module              (URL allowlist, DNS lookup, IP pinning, HTTPS probe)
  ├── readiness engine           (concurrent health + version, config presence, verdict)
  └── run module                 (unique partial active lock, idempotency, lease recovery)
      │  Mongoose over TLS
      ▼
MongoDB / MongoDB Atlas
```

Canonical technical references live in [`docs/`](docs/):

- [Architecture & Module Boundaries](docs/architecture.md) & [System Design](docs/architecture/system-design.md)
- [API Reference](docs/api.md) & [Database Schema](docs/database.md)
- [Threat Model](docs/security/threat-model.md) & [Implementation Guardrails](docs/implementation-guardrails.md)
- [Frontend Design](docs/frontend-design.md) & [Testing Guide](docs/testing.md)
- [Production Deployment Guide](docs/deployment.md)

---

## Local Setup & Installation

### Prerequisites

- **Node.js** `>=24 <25` and **npm** `>=11 <12`
- Local **MongoDB** instance for development (`npm run dev`), or Docker Engine + Compose plugin for production builds (Vitest integration tests and Playwright E2E use `mongodb-memory-server` automatically and do not require an external MongoDB instance)

### 1. Install Dependencies

```sh
git clone https://github.com/tarunshetty125/ReleaseProof.git
cd ReleaseProof
npm ci
```

### 2. Configure Environment Variables

Copy the example environment files and populate local values (never commit real secrets or `.env` files):

```sh
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Key `server/.env` variables:

- `PORT=5000`
- `NODE_ENV=development`
- `APP_ORIGIN=http://127.0.0.1:5173`
- `MONGODB_URI=mongodb://127.0.0.1:27017/releaseproof`
- `JWT_SECRET=<random-32+-character-secret>`
- `DEMO_TARGETS_ENABLED=true`
- `DEMO_TARGET_BASE_URL=http://127.0.0.1:5000/internal/demo-targets`

---

## Running & Verifying the Application

### Development Mode

Builds `@releaseproof/contracts` first, then starts the contracts watcher, Express backend, and Vite frontend concurrently:

```sh
npm run dev
```

Frontend serves at `http://127.0.0.1:5173` (proxying `/api` to `http://127.0.0.1:5000`).

### Production Build & Full Verification Suite

```sh
npm run format:check
npm run typecheck
npm run lint
npm test          # 285 Vitest tests: 17 client + 181 server + 87 contracts
npm run build     # Builds contracts, server dist, and client static bundle
```

### Playwright End-to-End & Accessibility Suite

Install Playwright's pinned Chromium binary once, then execute the full browser suite (`8/8` passing specs covering user journeys, ownership/CSRF isolation, SSRF rejection, 6 responsive viewports, light/dark themes, keyboard dialogs, reduced motion, and `axe-core` WCAG 2A/2AA checks):

```sh
npx playwright install --with-deps chromium
npm run test:e2e
```

For production Docker Compose deployment on AWS EC2 with Nginx, DuckDNS, Let's Encrypt HTTPS, and MongoDB Atlas, see [`docs/deployment.md`](docs/deployment.md).

---

## Screenshots & Visual Walkthrough

All screenshots below are genuine full-page Playwright Chromium captures stored in [`docs/assets/screenshots/`](docs/assets/screenshots).

### Dashboard (Light & Dark Themes)

![ReleaseProof Dashboard — Light Mode (1440x900)](docs/assets/screenshots/dashboard-1440x900.png)

![ReleaseProof Dashboard — Dark Mode (1440x900)](docs/assets/screenshots/06-dashboard-dark-1440x900.png)

### Verification Run Execution & Evidence Verdicts

![Run Configuration Dialog](docs/assets/screenshots/19-run-configuration-dialog-1440x900.png)

![Verification Evidence Passed — Dark Mode](docs/assets/screenshots/21-run-evidence-passed-dark-1440x900.png)

<details>
<summary>More screenshots: Authentication, Services, Releases, Probe Preview, Failed/Error Runs & Mobile Views (31 total captures)</summary>

| Area                                                           | Screenshot                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login (Light / Dark / Mobile)                                  | [`01-login-light-1440x900.png`](docs/assets/screenshots/01-login-light-1440x900.png) · [`02-login-dark-1440x900.png`](docs/assets/screenshots/02-login-dark-1440x900.png) · [`04-login-mobile-390x844.png`](docs/assets/screenshots/04-login-mobile-390x844.png)                                                                                                                                                                                                                                                                                                                                                              |
| Registration & Onboarding                                      | [`03-register-light-1440x900.png`](docs/assets/screenshots/03-register-light-1440x900.png) · [`05-dashboard-empty-1440x900.png`](docs/assets/screenshots/05-dashboard-empty-1440x900.png)                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Shell States (Collapsed / Mobile Sheet / Menu)                 | [`07-dashboard-sidebar-collapsed-1440x900.png`](docs/assets/screenshots/07-dashboard-sidebar-collapsed-1440x900.png) · [`08-mobile-navigation-sheet-360x800.png`](docs/assets/screenshots/08-mobile-navigation-sheet-360x800.png) · [`25-user-menu-dropdown-1440x900.png`](docs/assets/screenshots/25-user-menu-dropdown-1440x900.png)                                                                                                                                                                                                                                                                                        |
| Responsive Viewports (`360` / `390` / `768` / `1024` / `1920`) | [`dashboard-360x800.png`](docs/assets/screenshots/dashboard-360x800.png) · [`dashboard-390x844.png`](docs/assets/screenshots/dashboard-390x844.png) · [`dashboard-768x1024.png`](docs/assets/screenshots/dashboard-768x1024.png) · [`dashboard-1024x768.png`](docs/assets/screenshots/dashboard-1024x768.png) · [`dashboard-1920x1080.png`](docs/assets/screenshots/dashboard-1920x1080.png)                                                                                                                                                                                                                                  |
| Services CRUD                                                  | [`09-services-list-1440x900.png`](docs/assets/screenshots/09-services-list-1440x900.png) · [`10-service-create-1440x900.png`](docs/assets/screenshots/10-service-create-1440x900.png) · [`11-service-detail-1440x900.png`](docs/assets/screenshots/11-service-detail-1440x900.png) · [`12-service-edit-1440x900.png`](docs/assets/screenshots/12-service-edit-1440x900.png)                                                                                                                                                                                                                                                   |
| Releases & Target Contracts                                    | [`13-releases-list-1440x900.png`](docs/assets/screenshots/13-releases-list-1440x900.png) · [`14-releases-list-mobile-360x800.png`](docs/assets/screenshots/14-releases-list-mobile-360x800.png) · [`15-release-create-1440x900.png`](docs/assets/screenshots/15-release-create-1440x900.png) · [`16-release-detail-contract-1440x900.png`](docs/assets/screenshots/16-release-detail-contract-1440x900.png) · [`17-release-detail-probe-preview-1440x900.png`](docs/assets/screenshots/17-release-detail-probe-preview-1440x900.png) · [`18-release-edit-1440x900.png`](docs/assets/screenshots/18-release-edit-1440x900.png) |
| Run Verdicts (`Passed` / `Failed` / `Error`) & 404             | [`20-run-evidence-passed-light-1440x900.png`](docs/assets/screenshots/20-run-evidence-passed-light-1440x900.png) · [`22-run-evidence-failed-1440x900.png`](docs/assets/screenshots/22-run-evidence-failed-1440x900.png) · [`23-run-evidence-error-1440x900.png`](docs/assets/screenshots/23-run-evidence-error-1440x900.png) · [`24-not-found-404-1440x900.png`](docs/assets/screenshots/24-not-found-404-1440x900.png)                                                                                                                                                                                                       |

</details>

---

## AI Development Experience (Code0)

Prepared templates for documenting 3–5 **Code0** (`frigga.code0`) VS Code Extension activities live in [`docs/assessment/code0-activity-log.md`](docs/assessment/code0-activity-log.md) and [`docs/codezero/`](docs/codezero/):

- [Activity 01 — Architecture Understanding](docs/codezero/activity-01-architecture.md) (`Planned`)
- [Activity 02 — Run Engine & Idempotency](docs/codezero/activity-02-run-engine.md) (`Planned`)
- [Activity 03 — SSRF Debugging](docs/codezero/activity-03-ssrf-debugging.md) (`Planned`)
- [Activity 04 — Quality Review](docs/codezero/activity-04-quality-review.md) (`Planned`)
- [Activity 05 — Test Generation & Verification](docs/codezero/activity-05-test-generation.md) (`Planned`)

> **Transparency note:** All five activity logs are intentionally marked `Planned` / `Not started` until genuine VS Code Code0 sessions, inspected files, findings, and independent verification outputs are recorded without fabrication.

---

## Known Limitations

- **Single backend replica & synchronous execution:** Designed for one backend process executing verification runs synchronously (`TRUST_PROXY_HOPS=1`, startup recovery reconciles stale active runs from an earlier process). No background worker queues or horizontal job workers are used.
- **Explicit target allowlists & three fixed checks:** Targets must match server-side allowlists (`ALLOWED_PUBLIC_TARGET_BASE_URLS` or controlled internal demo routes); checks cover HTTP health, version field match, and required non-secret key presence only.
- **Auth session lifetime without revocation list:** JWT cookies have a fixed two-hour lifetime and logout clears the browser cookie without a server-side token blocklist.
- **Best-effort secret-key filtering:** Sensitive configuration key rejection relies on explicit naming/prototype checks rather than semantic secret scanning, and database integrity assumes trusted MongoDB administrator boundaries.
- **Client bundle chunking:** Route pages load from one compiled JS bundle (`~695 kB` raw / `~210 kB` gzip) rather than lazy route-level code splitting.
- **Accessibility verification scope:** Automated `@axe-core/playwright` WCAG 2A/2AA checks pass with 0 violations across tested light and dark views, which complements — rather than replaces — manual screen-reader evaluation across all states.
