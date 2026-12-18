<p align="center">
  <a href="https://releaseproofcode0.duckdns.org">
    <img src="docs/assets/hero-banner.png" alt="ReleaseProof — Evidence before exposure" width="100%" />
  </a>
</p>

<h1 align="center">ReleaseProof</h1>

<p align="center">
  <strong>Evidence before exposure.</strong><br />
  A full-stack TypeScript release readiness and verification platform that validates deployment targets before production traffic arrives.
</p>

<p align="center">
  <a href="https://releaseproofcode0.duckdns.org"><img src="https://img.shields.io/badge/Live_Demo-HTTPS_Online-16a34a?style=flat-square&logo=letsencrypt&logoColor=white" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/Node.js-24_LTS-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/TypeScript-6.0_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-19_%2B_shadcn%2Fui-09090b?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Express-5.x-27272a?style=flat-square&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas_%2F_Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Tests-285_Vitest_%2B_Playwright-2563eb?style=flat-square" alt="Tests" />
</p>

<p align="center">
  <a href="https://releaseproofcode0.duckdns.org">Live Application</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#product-walkthrough">Visual Walkthrough</a> ·
  <a href="#architecture--system-design">System Design</a> ·
  <a href="#running-locally">Running Locally</a> ·
  <a href="docs/deployment.md">Deployment Guide</a>
</p>

---

## Why ReleaseProof Exists

When shipping backend services across `development`, `staging`, and `production`, manual pre-release checks miss subtle failures: an endpoint returns `200` on an old build, a version field drifts from the tag you meant to ship, or an environment variable is missing right before cutover.

I built **ReleaseProof** around a single principle: **treat readiness as deterministic, inspectable evidence rather than a guess.** Every release binds an explicit deployment contract, probes live targets through SSRF-hardened backend transport, checks runtime configuration presence without ever persisting secret values, and locks the outcome in an immutable historical run record.

---

## How It Works

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>1. Services &amp; Explicit Target Contracts</h3>
      <p>Register services under owner-isolated accounts, then bind each release to an environment, expected semantic version, health path/status (<code>200–399</code>), version endpoint/JSON field, and required runtime config key names.</p>
    </td>
    <td width="50%" valign="top">
      <h3>2. SSRF-Hardened Backend Transport</h3>
      <p>Targets are matched against strict server-side allowlists, resolved via DNS while rejecting private/loopback/reserved IPs, pinned to resolved IP addresses over TLS, blocked from following redirects, and bounded to <code>4s</code> / <code>64 KB</code>.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>3. Deterministic Readiness Verdict</h3>
      <p>Executes <strong>Health</strong> and <strong>Version</strong> HTTP probes concurrently alongside <strong>Required Configuration</strong> key presence checks. Outcomes strictly resolve to <code>passed</code>, <code>failed</code>, or <code>error</code> with zero AI guesswork.</p>
    </td>
    <td width="50%" valign="top">
      <h3>4. Crash-Safe &amp; Idempotent Runs</h3>
      <p>Enforces one active run per release using MongoDB unique partial indexes, UUID <code>Idempotency-Key</code> deduplication (<code>201</code>/<code>200</code>/<code>202</code>/<code>409</code>), 30-second execution leases, fenced conditional updates, and startup recovery.</p>
    </td>
  </tr>
</table>

---

## Product Walkthrough

### Light & Dark Themes

Full system-coherent theme support persisted across sessions (`ThemeProvider` + WCAG AA contrast tokens verified via `@axe-core/playwright`).

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/dashboard-1440x900.png" alt="Dashboard — Light Mode" />
      <br /><sub><strong>Overview Dashboard (Light)</strong> — Real KPI totals, readiness breakdown &amp; activity</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/06-dashboard-dark-1440x900.png" alt="Dashboard — Dark Mode" />
      <br /><sub><strong>Overview Dashboard (Dark)</strong> — Obsidian surfaces with semantic status accents</sub>
    </td>
  </tr>
</table>

### Authentication (Light &amp; Dark)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/01-login-light-1440x900.png" alt="Login Page — Light Mode" />
      <br /><sub><strong>Sign In (Light)</strong> — Architectural guarantees paired with Zod-validated login</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/02-login-dark-1440x900.png" alt="Login Page — Dark Mode" />
      <br /><sub><strong>Sign In (Dark)</strong> — Persistent light/dark theme toggle before and after login</sub>
    </td>
  </tr>
</table>

### Responsive Mobile Experience (`360×800` &amp; `390×844`)

<table>
  <tr>
    <td width="33%" align="center" valign="top">
      <img src="docs/assets/screenshots/04-login-mobile-390x844.png" alt="Mobile Login" height="440" />
      <br /><sub><strong>Mobile Auth (390×844)</strong></sub>
    </td>
    <td width="33%" align="center" valign="top">
      <img src="docs/assets/screenshots/08-mobile-navigation-sheet-360x800.png" alt="Mobile Navigation Sheet" height="440" />
      <br /><sub><strong>Radix Navigation Sheet (360×800)</strong></sub>
    </td>
    <td width="33%" align="center" valign="top">
      <img src="docs/assets/screenshots/14-releases-list-mobile-360x800.png" alt="Mobile Releases Cards" height="440" />
      <br /><sub><strong>Stacked Mobile Table (&lt;768px)</strong></sub>
    </td>
  </tr>
</table>

### Target Contracts, Verification Dialog & Immutable Evidence

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/17-release-detail-probe-preview-1440x900.png" alt="Release Probe Preview Tab" />
      <br /><sub><strong>Release Contract &amp; Probe Preview</strong> — Inspect exact endpoints and transport guards</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/19-run-configuration-dialog-1440x900.png" alt="Run Configuration Dialog" />
      <br /><sub><strong>Execution-Only Runtime Input</strong> — Config values are checked in memory, never saved</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/20-run-evidence-passed-light-1440x900.png" alt="Run Evidence Passed" />
      <br /><sub><strong>Passed Verdict</strong> — <code>HEALTH_OK</code>, <code>VERSION_OK</code> &amp; <code>CONFIGURATION_OK</code></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/22-run-evidence-failed-1440x900.png" alt="Run Evidence Failed" />
      <br /><sub><strong>Failed / Error Verdicts</strong> — Preserves exact failure codes &amp; immutable snapshot</sub>
    </td>
  </tr>
</table>

<details>
<summary><strong>Browse All 31 Playwright UI Captures (Services, Releases, Viewports &amp; Error States)</strong></summary>

| Flow                               | Screenshots                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Auth &amp; Onboarding**          | [`01-login-light`](docs/assets/screenshots/01-login-light-1440x900.png) · [`02-login-dark`](docs/assets/screenshots/02-login-dark-1440x900.png) · [`03-register-light`](docs/assets/screenshots/03-register-light-1440x900.png) · [`04-login-mobile`](docs/assets/screenshots/04-login-mobile-390x844.png) · [`05-dashboard-empty`](docs/assets/screenshots/05-dashboard-empty-1440x900.png)                                                                              |
| **Responsive Dashboard Viewports** | [`360×800`](docs/assets/screenshots/dashboard-360x800.png) · [`390×844`](docs/assets/screenshots/dashboard-390x844.png) · [`768×1024`](docs/assets/screenshots/dashboard-768x1024.png) · [`1024×768`](docs/assets/screenshots/dashboard-1024x768.png) · [`1440×900`](docs/assets/screenshots/dashboard-1440x900.png) · [`1920×1080`](docs/assets/screenshots/dashboard-1920x1080.png)                                                                                     |
| **Shell Controls**                 | [`collapsed-sidebar`](docs/assets/screenshots/07-dashboard-sidebar-collapsed-1440x900.png) · [`mobile-sheet`](docs/assets/screenshots/08-mobile-navigation-sheet-360x800.png) · [`user-dropdown`](docs/assets/screenshots/25-user-menu-dropdown-1440x900.png)                                                                                                                                                                                                             |
| **Services Lifecycle**             | [`list`](docs/assets/screenshots/09-services-list-1440x900.png) · [`create`](docs/assets/screenshots/10-service-create-1440x900.png) · [`detail`](docs/assets/screenshots/11-service-detail-1440x900.png) · [`edit`](docs/assets/screenshots/12-service-edit-1440x900.png)                                                                                                                                                                                                |
| **Releases &amp; Targets**         | [`list`](docs/assets/screenshots/13-releases-list-1440x900.png) · [`mobile-list`](docs/assets/screenshots/14-releases-list-mobile-360x800.png) · [`create`](docs/assets/screenshots/15-release-create-1440x900.png) · [`contract-tab`](docs/assets/screenshots/16-release-detail-contract-1440x900.png) · [`probe-tab`](docs/assets/screenshots/17-release-detail-probe-preview-1440x900.png) · [`edit`](docs/assets/screenshots/18-release-edit-1440x900.png)            |
| **Run Verdicts &amp; 404**         | [`dialog`](docs/assets/screenshots/19-run-configuration-dialog-1440x900.png) · [`passed-light`](docs/assets/screenshots/20-run-evidence-passed-light-1440x900.png) · [`passed-dark`](docs/assets/screenshots/21-run-evidence-passed-dark-1440x900.png) · [`failed`](docs/assets/screenshots/22-run-evidence-failed-1440x900.png) · [`error`](docs/assets/screenshots/23-run-evidence-error-1440x900.png) · [`404`](docs/assets/screenshots/24-not-found-404-1440x900.png) |

</details>

---

## Architecture &amp; System Design

ReleaseProof is structured as a strict TypeScript modular-monolith npm workspace (`client`, `server`, `packages/contracts`):

```mermaid
flowchart LR
  subgraph Client["Browser Client (React 19 + shadcn/ui)"]
    UI["Pages & Workflows"]
    ZodC["@releaseproof/contracts\n(Shared Zod Validation)"]
    UI --> ZodC
  end

  subgraph Edge["Edge Reverse Proxy (Docker · Nginx 1.27)"]
    Nginx["HTTPS / TLS 1.2-1.3\nHSTS · SPA Fallback\n/internal -> 404"]
  end

  subgraph Backend["Express 5 Modular Monolith (Node 24 non-root)"]
    Auth["Auth & Origin CSRF\n(HS256 HTTP-only Cookies)"]
    CRUD["Service & Release\nModules (Owner-Scoped)"]
    Run["Run Lifecycle\n(Partial Unique Lock ·\nIdempotency · 30s Lease)"]
    Engine["Readiness Engine\n(Concurrent Health + Version ·\nConfig Presence Verdict)"]
    SSRF["SSRF Target Guard\n(Allowlist · DNS · IP Pin ·\nNo Redirects · 4s / 64KB)"]
  end

  subgraph External["Data & Verified Targets"]
    Atlas[("MongoDB / Atlas\n(TLS · Immutable Runs)")]
    Targets["Allowlisted Target\nEndpoints (HTTPS :443)"]
  end

  Client -->|"REST /api/* + Origin"| Edge
  Edge -->|"Proxy HTTP :5000"| Auth
  Auth --> CRUD
  CRUD --> Run
  Run --> Engine
  Engine --> SSRF
  CRUD <-->|"Mongoose TLS"| Atlas
  Run <-->|"Atomic Lock & Snapshot"| Atlas
  SSRF -->|"Pinned IP Probe"| Targets
```

For deeper architectural invariants, see [`docs/architecture/system-design.md`](docs/architecture/system-design.md) and ADRs [`0001`](docs/architecture/decisions/0001-modular-monolith.md)–[`0004`](docs/architecture/decisions/0004-deterministic-readiness-engine.md).

### Technical Stack

| Layer                | Technologies                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Database**         | MongoDB, Mongoose (`releaseproof_prod` on MongoDB Atlas; `mongodb-memory-server` in tests)                                         |
| **Backend**          | Node.js 24 LTS, Express.js 5, strict TypeScript 6, Zod, Pino, Helmet, `express-rate-limit`                                         |
| **Frontend**         | React 19, Vite 8, TypeScript 6, Tailwind CSS 4, shadcn/ui (Radix Dialog, DropdownMenu, Tooltip, Slot), Lucide icons, Axios, Sonner |
| **Contracts**        | `@releaseproof/contracts` workspace sharing Zod validation, DTOs, and error schemas across client and server                       |
| **Testing &amp; QA** | Vitest, React Testing Library, Supertest, Playwright (Chromium), `@axe-core/playwright`, ESLint, Prettier                          |
| **Infrastructure**   | Docker, Docker Compose, Nginx (`1.27-alpine`), AWS EC2 (Ubuntu), DuckDNS, Let's Encrypt Certbot                                    |

### Canonical Documentation

| Guide                                                                                                        | Focus                                                            |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| [Architecture](docs/architecture.md) &amp; [System Design](docs/architecture/system-design.md)               | Workspace boundaries, trust zones, ADRs                          |
| [API Reference](docs/api.md)                                                                                 | Auth, services, releases, runs, status semantics &amp; envelopes |
| [Database Design](docs/database.md)                                                                          | Schemas, partial unique indexes, lease &amp; fencing invariants  |
| [Security Threat Model](docs/security/threat-model.md) &amp; [Guardrails](docs/implementation-guardrails.md) | SSRF, CSRF Origin checks, secret hygiene                         |
| [Frontend Design](docs/frontend-design.md) &amp; [Testing Guide](docs/testing.md)                            | UI tokens, accessibility checks, test suites                     |
| [Deployment Guide](docs/deployment.md)                                                                       | EC2, Docker Compose, Nginx, DuckDNS, Certbot &amp; Atlas setup   |

---

## Running Locally

### Prerequisites

- **Node.js** `24 LTS` (`>=24 <25`) &amp; **npm** `11` (`>=11 <12`)
- **MongoDB** running locally for `npm run dev` (Vitest integration tests and Playwright E2E start isolated `mongodb-memory-server` instances automatically)

### Setup &amp; Development

```sh
git clone https://github.com/tarunshetty125/ReleaseProof.git
cd ReleaseProof
npm ci

cp server/.env.example server/.env
cp client/.env.example client/.env
```

Configure `server/.env` with `APP_ORIGIN=http://127.0.0.1:5173`, `MONGODB_URI=mongodb://127.0.0.1:27017/releaseproof`, a 32+ character `JWT_SECRET`, and `DEMO_TARGETS_ENABLED=true`, then start:

```sh
npm run dev
```

Frontend serves at `http://127.0.0.1:5173` and proxies `/api` to `http://127.0.0.1:5000`.

### Quality Gates &amp; Tests

```sh
npm run format:check
npm run typecheck
npm run lint
npm test          # 285 Vitest tests (17 client + 181 server + 87 contracts)
npm run build
```

Playwright end-to-end &amp; WCAG accessibility verification:

```sh
npx playwright install --with-deps chromium
npm run test:e2e
```

---

## AI Development Experience (Code0)

I evaluated **Code0** (`CodeZero` VS Code extension, configured with `Kimi 3.1 Pro`) against this repository across architecture inspection, run-engine tracing, security review, quality/privacy auditing, and test mapping — independently cross-checking every claim against the codebase and runtime test suites:

- **[Activity 01 — Architecture & Entry Points](docs/codezero/activity-01-architecture.md) (`Completed`):** Verified workspace boundaries (`client`, `server`, `packages/contracts`), Express `Routes -> Controllers -> Services -> Repositories -> Models` layering, and `client/index.html` -> `main.tsx` vs. unused `main.ts` (catching a stale metadata claim from an earlier revision during independent review).
- **[Activity 02 — Run Engine, Concurrency & Recovery](docs/codezero/activity-02-run-engine.md) (`Completed`):** Traced `executeReadiness` (`Promise.allSettled`), 13-step run execution, same-key idempotency (`200`/`201`/`202`/`409`), fail-closed verdicts, 30s lock/lease fencing, and surfaced a subtle post-creation persistence recovery path handled by lease expiration.
- **[Activity 04 — Dependency, Quality & Privacy Audit](docs/codezero/activity-04-quality-review.md) (`Completed`):** Mapped direct runtime dependencies, HTTP error normalization (`400`/`413`/`422`/`503`/`500`), DTO secret exclusion, and noted that Code0's initial index lookup had no snapshot (falling back cleanly to local checkout inspection).
- **[Activity 03 — SSRF Target-Security Inspection](docs/codezero/activity-03-ssrf-debugging.md) &amp; [Activity 05 — Test Coverage Inventory](docs/codezero/activity-05-test-generation.md):** Recorded static source reviews of DNS pinning, TLS SNI, 64 KB limits, and checked-in test expectations (kept honestly as `Planned` for actual runtime debugging/generation).

Full verification index: [`docs/assessment/code0-activity-log.md`](docs/assessment/code0-activity-log.md) · QA suite: [`testcases/README.md`](testcases/README.md) · Defect & observation log: [`testcases/BUG-REPORTS.md`](testcases/BUG-REPORTS.md).

---

## Known Limitations

- **Single backend replica:** Synchronous verification execution assumes one backend process (`TRUST_PROXY_HOPS=1`) without Redis or external worker queues.
- **Explicit target allowlists:** Probes only run against allowlisted HTTPS targets (or controlled local demo targets) across three fixed checks (health, version, required config presence).
- **Cookie TTL without token revocation store:** HTTP-only JWT cookies expire after 2 hours; logout clears the browser cookie without a server-side blocklist.
- **Single-chunk client build &amp; automated a11y scope:** Pages bundle into one JS chunk (`~695 kB` raw / `~210 kB` gzip), and `@axe-core/playwright` checks supplement manual screen-reader evaluation.
