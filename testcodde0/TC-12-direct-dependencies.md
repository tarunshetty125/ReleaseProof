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

Recorded in `docs/codezero/activity-04-quality-review.md` (`Verified direct dependencies`):

- Listed and matched manifest declarations to source imports for `react`, `react-dom`, `react-router-dom`, `axios`, `zod`, `@releaseproof/contracts`, `express`, `cookie-parser`, `helmet`, `mongoose`, `bcrypt`, `jsonwebtoken`, `express-rate-limit`, `pino`, `pino-http`, `ipaddr.js`, Radix UI, `class-variance-authority`, `clsx`, `tailwind-merge`, plus Vite/Tailwind, Vitest, and Playwright test tooling. Confirmed server target probing uses Node `node:http`/`node:https` rather than Axios.

## Relevant Source Files

- `package.json`
- `packages/contracts/package.json`
- `server/package.json`
- `client/package.json`

## Independent Verification Method

Compare Code0's list line-by-line against `dependencies` and `devDependencies` keys in all 4 `package.json` manifests.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-12-direct-dependencies.png`)._

## Result & Defect / Observation

- **Result:** `Pass` (with completeness observation)
- **Defect / Observation:** Verified all listed direct dependencies against `package.json`, `client/package.json`, `server/package.json`, and `packages/contracts/package.json`. **Observation (`CODE0-DEP-01`):** Table grouped packages across client and server rather than listing separate manifest tables, and omitted `lucide-react`, `sonner`, and `@fontsource-variable/*`. Note: transitive dependency check (`TC-13`) remains separately `Blocked`.
