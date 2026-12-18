# TC-12 — Identify Direct Dependencies

- **Test ID:** TC-12
- **Test Objective:** Verify Code0 accurately inspects workspace manifests and separates direct runtime dependencies from devDependencies across `client`, `server`, `packages/contracts`, and root.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Inspect all `package.json` manifests in this repository. List the direct runtime `dependencies` (separately from `devDependencies`) for `@releaseproof/contracts`, `@releaseproof/server`, `@releaseproof/client`, and the root workspace.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 reports accurately:

- **Root `package.json`:** `devDependencies` only (`@axe-core/playwright`, `@playwright/test`, `concurrently`, `eslint`, `prettier`, `typescript`, `typescript-eslint`); zero runtime `dependencies`.
- **`@releaseproof/contracts`:** `zod` (runtime); `vitest` (dev).
- **`@releaseproof/server`:** `@releaseproof/contracts`, `bcrypt`, `cookie-parser`, `express`, `express-rate-limit`, `helmet`, `ipaddr.js`, `jsonwebtoken`, `mongoose`, `pino`, `pino-http`, `zod` (plus devDeps such as `mongodb-memory-server`, `supertest`, `tsx`, `vitest`, `@types/*`).
- **`@releaseproof/client`:** `@fontsource-variable/geist`, `@fontsource-variable/geist-mono`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-slot`, `@radix-ui/react-tooltip`, `@releaseproof/contracts`, `axios`, `class-variance-authority`, `clsx`, `lucide-react`, `react`, `react-dom`, `react-router-dom`, `sonner`, `tailwind-merge`, `zod` (plus devDeps such as `tailwindcss`, `@tailwindcss/vite`, `vite`, `vitest`, `@testing-library/*`).

## Actual Code0 Response

Versions below are the direct ranges/specifications observed in each manifest, not inferred transitives.

### Root `package.json`

- **Runtime `dependencies`:** none; the manifest has no `dependencies` field.
- **`devDependencies`:** `@axe-core/playwright: ^4.14.1`, `@playwright/test: ^1.66.1`, `concurrently: 10.1.0`, `eslint: 10.17.0`, `prettier: 3.10.3`, `typescript: 6.0.3`, `typescript-eslint: 8.76.0`.

### `packages/contracts/package.json` (`@releaseproof/contracts`)

- **Runtime:** `zod: 4.6.7`.
- **Development:** `vitest: 5.1.2`.

### `server/package.json` (`@releaseproof/server`)

- **Runtime:** `@releaseproof/contracts: *`, `bcrypt: ^6.0.0`, `cookie-parser: ^1.4.7`, `express: 5.3.0`, `express-rate-limit: ^8.7.6`, `helmet: ^9.0.0`, `ipaddr.js: ^2.5.0`, `jsonwebtoken: ^9.0.3`, `mongoose: ^9.13.6`, `pino: ^10.4.0`, `pino-http: ^11.0.0`, `zod: 4.6.7`.
- **Development:** `@types/bcrypt: ^6.0.0`, `@types/cookie-parser: ^1.4.10`, `@types/express: 5.0.6`, `@types/jsonwebtoken: ^9.0.10`, `@types/node: 24.13.6`, `@types/supertest: ^7.2.1`, `mongodb-memory-server: ^12.0.0`, `supertest: ^7.3.2`, `tsx: 4.23.16`, `vitest: 5.1.2`.

### `client/package.json` (`@releaseproof/client`)

- **Runtime:** `@fontsource-variable/geist: ^5.3.1`, `@fontsource-variable/geist-mono: ^5.3.1`, `@radix-ui/react-dialog: ^1.3.6`, `@radix-ui/react-dropdown-menu: ^2.3.1`, `@radix-ui/react-slot: ^1.5.4`, `@radix-ui/react-tooltip: ^1.5.1`, `@releaseproof/contracts: *`, `axios: ^1.22.0`, `class-variance-authority: ^0.7.1`, `clsx: ^2.1.1`, `lucide-react: ^1.94.0`, `react: 19.3.1`, `react-dom: 19.3.1`, `react-router-dom: ^7.18.8`, `sonner: ^2.0.8`, `tailwind-merge: ^3.7.3`, `zod: 4.6.7`.
- **Development:** `@tailwindcss/vite: 4.3.5`, `@testing-library/jest-dom: ^8.0.0`, `@testing-library/react: ^16.3.3`, `@testing-library/user-event: ^14.6.15`, `@types/node: 24.13.6`, `@types/react: 19.3.4`, `@types/react-dom: 19.3.0`, `@vitejs/plugin-react: 6.3.1`, `eslint-plugin-react-hooks: 7.1.1`, `eslint-plugin-react-refresh: 0.5.8`, `jsdom: 29.0.0`, `tailwindcss: 4.3.5`, `vite: 8.4.4`, `vitest: 5.1.2`.

The root workspace scripts orchestrate these workspaces but do not create a root runtime package dependency. `@releaseproof/contracts` is an internal workspace runtime dependency of both client and server, not an external registry relationship inferred from its name.

## Relevant Source Files

- `package.json`
- `packages/contracts/package.json`
- `server/package.json`
- `client/package.json`

## Independent Verification Method

Audit every package name and declared version range in Code0's answer line-by-line against `dependencies` and `devDependencies` across all four workspace manifests (`package.json`, `packages/contracts/package.json`, `server/package.json`, and `client/package.json`), verifying clean separation between runtime dependencies, development tooling, and workspace-internal links (`"*"`).

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-12-direct-dependencies.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified with 100% accuracy across all four workspace manifests:
  - **Root (`package.json:30-38`):** Zero runtime `dependencies` field; all 7 `devDependencies` match exact semver strings (`@axe-core/playwright: ^4.14.1`, `@playwright/test: ^1.66.1`, `concurrently: 10.1.0`, `eslint: 10.17.0`, `prettier: 3.10.3`, `typescript: 6.0.3`, `typescript-eslint: 8.76.0`).
  - **Contracts (`packages/contracts/package.json:25-30`):** Runtime `zod: 4.6.7` and dev `vitest: 5.1.2` match verbatim.
  - **Server (`server/package.json:17-42`):** All 12 runtime entries (`@releaseproof/contracts: *`, `bcrypt`, `cookie-parser`, `express`, `express-rate-limit`, `helmet`, `ipaddr.js`, `jsonwebtoken`, `mongoose`, `pino`, `pino-http`, `zod`) and 10 devDependencies match exact ranges.
  - **Client (`client/package.json:15-49`):** All 17 runtime entries (`@fontsource-variable/*`, `@radix-ui/*`, `@releaseproof/contracts: *`, `axios`, `class-variance-authority`, `clsx`, `lucide-react`, `react`, `react-dom`, `react-router-dom`, `sonner`, `tailwind-merge`, `zod`) and 14 devDependencies match exact ranges, properly identifying `@releaseproof/contracts` as an internal workspace dependency rather than an external registry package.
