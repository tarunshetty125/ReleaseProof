# Testing Strategy

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Verified across 285 Vitest tests, 8/8 Playwright E2E tests, isolated Docker smoke, and live HTTPS checks

Operational commands live in [testing guide](../testing.md). This document defines what must be verified.

## Levels and tools

- **Contracts:** Vitest parsing/rejection tests for every exported Zod schema and public export.
- **Backend unit:** pure verdict/configuration/URL/policy tests with no external network.
- **Backend integration:** Supertest, isolated MongoDB Memory Server databases, and local controlled HTTP/HTTPS targets.
- **Frontend:** Vitest, jsdom, and React Testing Library with mocked API modules.
- **Manual:** real failed/passing workflows, persistence, deployment, and responsive/accessibility checks.

Vitest transformation and Vite builds do not replace strict `tsc` checks.

## Required scenarios

### Contracts

Valid and malformed primitives, every domain value, success/error envelopes, optional versus nullable properties, unknown fields where strict, and pagination defaults/boundaries. Public exports must be exercised behaviorally, not checked only for existence.

### Authentication and ownership

Registration/login/logout, cookie attributes and expiry, password UTF-8 byte boundaries, Origin/Fetch Metadata, generic credential errors, and two-user isolation.

### Readiness and runs

Health/version/configuration outcomes; complete fail-closed matrix; 201/200/202/409 behavior; same/different-key races; uncertain-response retries; expired and unexpired recovery; startup reconciliation; lock fencing; repeated finalization; release-edit snapshots; and immutable history.

### SSRF and targets

IPv4/IPv6 private/local/reserved ranges, mapped/alternate IPs, userinfo/prefix/traversal confusion, mixed DNS answers, rebinding, connection pinning, TLS hostname mismatch, redirects, every timeout phase, response overflow, and exact internal-demo boundaries.

### Privacy and persistence

Sensitive-key rejection, no configuration values/hashes in runs or logs, no raw target bodies, no internal lock/lease/password fields in DTOs, non-destructive index creation, and safe failure on duplicate unique data.

### Browser E2E strategy

Playwright tests cover registration/session restoration, service and release workflows, passing/failed/error verification, ownership isolation, origin enforcement, responsive viewports, and axe accessibility scans with keyboard dialog checks and reduced motion. Tests run serially against the compiled backend and isolated fixtures; core journeys never use fake API responses. `test:e2e` also validates mobile navigation, no horizontal overflow, and captures genuine screenshots only after workflows succeed.

The suite has now executed successfully: **8/8 Playwright tests passed**, including registration/session restoration, service and release workflows, passing/failed/error verification, ownership isolation, origin enforcement, responsive layouts across six viewports (`360×800`, `390×844`, `768×1024`, `1024×768`, `1440×900`, `1920×1080`), light/dark theme accessibility scans (`wcag2a`/`wcag2aa`), keyboard dialog behavior, console hygiene, and reduced motion. All 31 showcase and responsive screenshots in `docs/assets/screenshots/` are genuine outputs of the suite. No full WCAG-compliance claim is inferred from automated checks alone.

### Frontend implementation tests

The client has API contract tests plus React component tests for auth, session restoration, forms, service/release tables, verification execution, idempotency, polling, error states, and accessibility-relevant interactions. `client/vite.config.ts` registers `tests/setup.ts` for jsdom and jest-dom. Node transport tests use the HTTP adapter to avoid jsdom CORS behavior.

These tests do not substitute for responsive browser, Playwright, or full end-to-end verification, which are covered by the Playwright E2E suite executed above (`npm run test:e2e`).

### Frontend

Auth expiration, Origin errors, invalid server responses, request races, bounded polling, idempotency-key reuse/new keys, forms, loading/empty/error states, responsive navigation, keyboard access, and reduced motion.

## Isolation

Each integration suite uses an isolated database and controlled cleanup. Tests never use Atlas, EC2, DuckDNS, production secrets, or public target endpoints. Docker smoke tests use disposable configuration and are distinct from hosted EC2/Atlas/HTTPS verification.

## CI gates

Clean install; contracts build; all strict type-checks; lint/format; contracts, backend, frontend, and security tests; production compilation; and Docker builds. Production startup/health verification is also required before a deployment claim.

See [definition of done](definition-of-done.md). No scenario is marked passed without actual output and a source revision when available.
