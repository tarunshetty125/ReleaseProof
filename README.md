# ReleaseProof

**Evidence before exposure.**

I built **ReleaseProof** to solve a recurring deployment headache: making sure a service release is actually healthy, running the expected build version, and configured cleanly _before_ routing production traffic to it. Instead of relying on manual checklists or guesswork, each release binds an explicit deployment target contract and runs deterministic verification checks that leave behind immutable run evidence.

- **Repository:** <https://github.com/tarunshetty125/ReleaseProof>
- **Live Demo (HTTPS):** <https://releaseproofcode0.duckdns.org>

---

## Why I Built It & How It Works

When shipping services across `development`, `staging`, and `production`, teams often hit subtle drift: an endpoint still answers `200`, or the deployed artifact tag didn't update, or a required runtime config key is missing.

ReleaseProof enforces a clean verification gate:

1. **Register a service** under your authenticated account (`checkout-api`, `billing-worker`, etc.).
2. **Create a release contract** specifying the environment, expected semantic version, target `baseUrl`, health path/status (`200–399`), version endpoint/JSON field, and required runtime config key names.
3. **Trigger verification checks** with non-secret runtime configuration values (evaluated in memory, never saved to MongoDB or logged).
4. **Inspect deterministic evidence** (`passed`, `failed`, or `error`) backed by an immutable target snapshot — zero AI guessing on release readiness.

---

## Core Features

- **Cookie Auth & Tenant Isolation:** Registration, login, logout, and session restoration via HTTP-only HS256 JWT cookies, strict `Origin` header validation against CSRF, rate-limited auth routes, and owner-scoped queries (`404` for unowned resources).
- **SSRF-Hardened Target Probing:** Rejects unlisted base URLs, validates DNS lookups against private/loopback/link-local/reserved IPs, pins resolved IPs per TLS request, blocks HTTP redirects, and enforces a 4-second check deadline with a 64 KB response size cap.
- **Concurrent & Crash-Safe Run Lifecycle:** Enforces one active run per release via MongoDB unique partial indexes, UUID `Idempotency-Key` deduplication (`201`/`200`/`202`/`409`), 30-second execution leases, fenced conditional finalization, and startup crash recovery.
- **Modern Dashboard (`shadcn/ui` + Light/Dark Themes):** Built with React 19, Tailwind CSS v4, Radix primitives, Lucide icons, and Sonner notifications — featuring collapsible desktop navigation, mobile `Sheet` drawer, real status distribution bars, probe URL preview tabs, and detailed check cards.

---

## Tech Stack

- **Database:** MongoDB + Mongoose (`releaseproof_prod` on MongoDB Atlas in production; isolated `mongodb-memory-server` in automated tests)
- **Backend:** Node.js 24 LTS, Express.js 5, strict TypeScript 6, Zod, Pino, Helmet, `express-rate-limit`
- **Frontend:** React 19, Vite 8, TypeScript 6, Tailwind CSS 4, shadcn/ui (`Radix Dialog`, `DropdownMenu`, `Tooltip`, `Slot`), Lucide React, React Router DOM, Axios, Sonner
- **Shared Contracts:** `@releaseproof/contracts` npm workspace sharing Zod request, response, DTO, and error schemas between backend and frontend
- **Testing & QA:** Vitest, React Testing Library, Supertest, Playwright (Chromium), `@axe-core/playwright`, ESLint, Prettier
- **Deployment:** Docker, Docker Compose, Nginx (`1.27-alpine`), AWS EC2 (Ubuntu), DuckDNS, Let's Encrypt Certbot

---

## Architecture

The codebase uses a modular-monolith workspace layout (`client`, `server`, `packages/contracts`):

```text
Browser (React 19 + shadcn/ui + Tailwind CSS v4)
      │  HTTPS / REST + HTTP-only JWT cookie + Origin check
      ▼
Nginx Reverse Proxy (client container · TLS 1.2/1.3 · blocks /internal -> 404)
      │  Internal Docker network (/api/*)
      ▼
Express Modular Monolith (server container · Node 24 non-root)
  ├── auth & user modules        (bcrypt + HS256 cookie sessions)
  ├── service & release modules  (owner-scoped CRUD + target contract binding)
  ├── target module              (URL allowlist, DNS lookup, IP pinning, HTTPS probe)
  ├── readiness engine           (concurrent health + version, config check, verdict)
  └── run module                 (partial unique active lock, idempotency, lease recovery)
      │  Mongoose over TLS
      ▼
MongoDB / MongoDB Atlas
```

Deeper technical notes live in [`docs/`](docs/):

- [Architecture Overview](docs/architecture.md) & [System Design](docs/architecture/system-design.md)
- [API Contracts](docs/api.md) & [Database Design](docs/database.md)
- [Security Threat Model](docs/security/threat-model.md) & [Implementation Guardrails](docs/implementation-guardrails.md)
- [Frontend Design](docs/frontend-design.md) & [Testing Guide](docs/testing.md)
- [Deployment Guide](docs/deployment.md)

---

## Running Locally

### Prerequisites

- **Node.js** `24 LTS` (`>=24 <25`) and **npm** `11` (`>=11 <12`)
- **MongoDB** running locally for `npm run dev` (Vitest integration tests and Playwright E2E spin up `mongodb-memory-server` automatically)

### 1. Clone & Install

```sh
git clone https://github.com/tarunshetty125/ReleaseProof.git
cd ReleaseProof
npm ci
```

### 2. Configure Environment

```sh
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` for your local setup (`APP_ORIGIN=http://127.0.0.1:5173`, `MONGODB_URI=mongodb://127.0.0.1:27017/releaseproof`, random 32+ character `JWT_SECRET`, and `DEMO_TARGETS_ENABLED=true`).

### 3. Start Dev Servers

```sh
npm run dev
```

This builds `@releaseproof/contracts` and runs the contracts watcher, Express API (`http://127.0.0.1:5000`), and Vite frontend (`http://127.0.0.1:5173`).

### 4. Verify & Build

```sh
npm run format:check
npm run typecheck
npm run lint
npm test          # 285 Vitest tests (17 client, 181 server, 87 contracts)
npm run build
```

For real end-to-end browser, accessibility, and responsive verification:

```sh
npx playwright install --with-deps chromium
npm run test:e2e  # 8/8 Playwright tests across Chromium viewports and light/dark themes
```

---

## Screenshots

Every screenshot below is captured directly from the running app via Playwright (`docs/assets/screenshots/`).

### Dashboard (Light & Dark Modes)

![ReleaseProof Dashboard — Light Mode](docs/assets/screenshots/dashboard-1440x900.png)

![ReleaseProof Dashboard — Dark Mode](docs/assets/screenshots/06-dashboard-dark-1440x900.png)

### Running Checks & Evidence View

![Run Readiness Dialog](docs/assets/screenshots/19-run-configuration-dialog-1440x900.png)

![Passed Verification Evidence — Dark Mode](docs/assets/screenshots/21-run-evidence-passed-dark-1440x900.png)

<details>
<summary>Full Gallery (31 Captures): Auth, Services, Releases, Probe Preview, Failed/Error Verdicts & Mobile</summary>

| Flow                                                           | Captures                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login (Light / Dark / Mobile)                                  | [`01-login-light-1440x900.png`](docs/assets/screenshots/01-login-light-1440x900.png) · [`02-login-dark-1440x900.png`](docs/assets/screenshots/02-login-dark-1440x900.png) · [`04-login-mobile-390x844.png`](docs/assets/screenshots/04-login-mobile-390x844.png)                                                                                                                                                                                                                                                                                                                                                              |
| Sign Up & Empty Dashboard                                      | [`03-register-light-1440x900.png`](docs/assets/screenshots/03-register-light-1440x900.png) · [`05-dashboard-empty-1440x900.png`](docs/assets/screenshots/05-dashboard-empty-1440x900.png)                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Shell States (Collapsed Sidebar / Mobile Sheet / Menu)         | [`07-dashboard-sidebar-collapsed-1440x900.png`](docs/assets/screenshots/07-dashboard-sidebar-collapsed-1440x900.png) · [`08-mobile-navigation-sheet-360x800.png`](docs/assets/screenshots/08-mobile-navigation-sheet-360x800.png) · [`25-user-menu-dropdown-1440x900.png`](docs/assets/screenshots/25-user-menu-dropdown-1440x900.png)                                                                                                                                                                                                                                                                                        |
| Responsive Viewports (`360` / `390` / `768` / `1024` / `1920`) | [`dashboard-360x800.png`](docs/assets/screenshots/dashboard-360x800.png) · [`dashboard-390x844.png`](docs/assets/screenshots/dashboard-390x844.png) · [`dashboard-768x1024.png`](docs/assets/screenshots/dashboard-768x1024.png) · [`dashboard-1024x768.png`](docs/assets/screenshots/dashboard-1024x768.png) · [`dashboard-1920x1080.png`](docs/assets/screenshots/dashboard-1920x1080.png)                                                                                                                                                                                                                                  |
| Services                                                       | [`09-services-list-1440x900.png`](docs/assets/screenshots/09-services-list-1440x900.png) · [`10-service-create-1440x900.png`](docs/assets/screenshots/10-service-create-1440x900.png) · [`11-service-detail-1440x900.png`](docs/assets/screenshots/11-service-detail-1440x900.png) · [`12-service-edit-1440x900.png`](docs/assets/screenshots/12-service-edit-1440x900.png)                                                                                                                                                                                                                                                   |
| Releases & Target Contracts                                    | [`13-releases-list-1440x900.png`](docs/assets/screenshots/13-releases-list-1440x900.png) · [`14-releases-list-mobile-360x800.png`](docs/assets/screenshots/14-releases-list-mobile-360x800.png) · [`15-release-create-1440x900.png`](docs/assets/screenshots/15-release-create-1440x900.png) · [`16-release-detail-contract-1440x900.png`](docs/assets/screenshots/16-release-detail-contract-1440x900.png) · [`17-release-detail-probe-preview-1440x900.png`](docs/assets/screenshots/17-release-detail-probe-preview-1440x900.png) · [`18-release-edit-1440x900.png`](docs/assets/screenshots/18-release-edit-1440x900.png) |
| Passed / Failed / Error Runs & 404                             | [`20-run-evidence-passed-light-1440x900.png`](docs/assets/screenshots/20-run-evidence-passed-light-1440x900.png) · [`22-run-evidence-failed-1440x900.png`](docs/assets/screenshots/22-run-evidence-failed-1440x900.png) · [`23-run-evidence-error-1440x900.png`](docs/assets/screenshots/23-run-evidence-error-1440x900.png) · [`24-not-found-404-1440x900.png`](docs/assets/screenshots/24-not-found-404-1440x900.png)                                                                                                                                                                                                       |

</details>

---

## Code0 Assessment Documentation

Structured activity files for the **Code0** (`frigga.code0`) VS Code extension workflow live in [`docs/assessment/code0-activity-log.md`](docs/assessment/code0-activity-log.md) and [`docs/codezero/`](docs/codezero/):

- [Activity 01 — Architecture Understanding](docs/codezero/activity-01-architecture.md)
- [Activity 02 — Run Engine & Idempotency](docs/codezero/activity-02-run-engine.md)
- [Activity 03 — SSRF Debugging](docs/codezero/activity-03-ssrf-debugging.md)
- [Activity 04 — Quality Review](docs/codezero/activity-04-quality-review.md)
- [Activity 05 — Test Generation & Verification](docs/codezero/activity-05-test-generation.md)

---

## Known Limitations

- **Single backend replica & synchronous execution:** Runs execute synchronously inside one backend process (`TRUST_PROXY_HOPS=1`) without distributed job queues or Redis.
- **Explicit target allowlists & three checks:** Verification is scoped to allowlisted HTTPS targets and checks HTTP health, expected version matching, and non-secret configuration key presence only.
- **Cookie session without revocation store:** JWT cookies use a 2-hour TTL; logout clears the browser cookie without maintaining a server-side token blocklist.
- **Client bundle splitting & accessibility testing scope:** Pages currently ship in one minified Vite bundle (`~695 kB` raw / `~210 kB` gzip), and automated `@axe-core/playwright` checks supplement rather than replace manual assistive-technology testing.
