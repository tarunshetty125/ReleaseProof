# TC-04 — Explain Frontend Architecture

- **Test ID:** TC-04
- **Test Objective:** Verify that Code0 accurately explains the React 19 frontend layers, routing/auth guards, API/Zod contract layer, theming, and shadcn/ui component split.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Explain the frontend architecture in `client/src/`. Describe routing and route guards, state management, the API client and validation layer, theming, and how shadcn/ui UI primitives are organized relative to domain components.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 identifies:

- Three-layer structure: centralized Axios modules + Zod response parsing (`client/src/api/axios.ts`, `contract.ts`, `auth.api.ts`, `services.api.ts`, `releases.api.ts`, `runs.api.ts`), reusable shadcn/ui primitives (`client/src/components/ui/`) + common/domain components (`components/auth`, `components/services`, `components/releases`, `components/runs`, `components/layout`), and route-level pages (`client/src/pages/`).
- Contexts & hooks: `AuthContext` (session user restored via `/api/auth/me` and `auth:unauthorized` event), `ThemeContext` (`releaseproof_theme` in `localStorage`, `.dark` root class), `useAsyncData`, `useRunExecution`.
- Routing (`client/src/routes/AppRoutes.tsx`): `PublicOnlyRoute` (`/login`, `/register`) and `ProtectedRoute` -> `AppLayout` (`/`, `/services*`, `/releases*`, `/runs/:runId`, `*` 404).

## Actual Code0 Response

### Routing and route guards

`client/src/main.tsx` mounts `App`; `client/src/App.tsx` composes `ThemeProvider`, `BrowserRouter`, `AuthProvider`, `AppRoutes`, and a theme-aware Sonner toaster. `client/src/routes/AppRoutes.tsx` exposes `/login` and `/register` through `PublicOnlyRoute`; the index dashboard, service, release, and `/runs/:runId` pages sit under `ProtectedRoute` and `AppLayout`; `*` renders `NotFoundPage`.

`client/src/routes/ProtectedRoute.tsx` shows `TableSkeleton` while session state loads. Unauthenticated protected navigation redirects to `/login` with the original pathname. `PublicOnlyRoute` redirects authenticated users through `safeRedirectPath`, which accepts only strings beginning with `/` but not `//`, otherwise `/`.

### State, API, and validation

State is React context plus local hooks, not a separate store. `AuthContext.tsx` owns `UserDto | null`, loading, login/register/logout, initial `authApi.me()` restoration, and `auth:unauthorized` cleanup. `ThemeContext.tsx` owns `light`/`dark` state. Feature state lives in hooks such as `useAsyncData` and `useRunExecution`.

`client/src/api/axios.ts` creates Axios with `baseURL: "/api"`, `withCredentials: true`, a `10_000` ms timeout, and JSON content type. Its response interceptor normalizes errors and dispatches `auth:unauthorized` for non-login/register 401 responses. `client/src/api/contract.ts` supplies optional `AbortSignal` configuration and `parseWithSchema`; invalid server payloads throw `INVALID_SERVER_RESPONSE`. Domain API modules validate and unwrap shared response DTOs.

### Theming

`ThemeContext.tsx` stores `releaseproof_theme`, defaults to `light`, toggles the root `.dark` class and `colorScheme`, and tolerates storage failures. `client/src/index.css` imports Tailwind, defines `@custom-variant dark`, separate `:root` and `.dark` `--rp-*` colors, and maps them into Tailwind `@theme inline` tokens. It also sets Geist font families, a 320 px minimum viewport, and reduced-motion overrides.

### shadcn/ui versus domain components

`client/src/components/ui/` contains reusable primitives such as `button.tsx`, `dialog.tsx`, `card.tsx`, `table.tsx`, `alert.tsx`, and `tooltip.tsx`. These wrap Radix primitives where needed and compose classes with `class-variance-authority` and `cn` from `client/src/lib/utils.ts` (`clsx` plus `tailwind-merge`).

Feature components are separated into `components/auth/`, `components/common/`, `components/layout/`, `components/services/`, `components/releases/`, and `components/runs/`. For example, `RunConfigurationDialog.tsx` composes UI `Dialog`, `Button`, `Textarea`, `Alert`, and `Badge` with run-specific parsing and execution logic. Pages under `client/src/pages/` orchestrate these domain components and hooks; HTTP remains in `client/src/api/`, consistent with `docs/architecture/module-boundaries.md:41-42`.

## Relevant Source Files

- `client/src/App.tsx`
- `client/src/routes/AppRoutes.tsx`
- `client/src/routes/ProtectedRoute.tsx`
- `client/src/context/AuthContext.tsx`
- `client/src/context/ThemeContext.tsx`
- `client/src/api/axios.ts`
- `client/src/api/contract.ts`
- `client/src/layouts/AppLayout.tsx`

## Independent Verification Method

1. Inspect `client/src/App.tsx`, `client/src/routes/AppRoutes.tsx`, and `client/src/routes/ProtectedRoute.tsx` to verify routing tree structure, skeleton loading states, and redirect safety guards.
2. Inspect `client/src/context/AuthContext.tsx`, `client/src/context/ThemeContext.tsx`, `client/src/index.css`, `client/src/api/axios.ts`, and `client/src/api/contract.ts` to confirm React state architecture, token variables, Axios configuration, and schema validation.
3. Inspect `client/src/components/ui/button.tsx` and `client/src/components/runs/RunConfigurationDialog.tsx` to confirm strict separation between shadcn/ui primitives and domain components.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-04-frontend-architecture.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified against the client codebase:
  - **Routing & Guards:** `AppRoutes.tsx:21-41` separates public-only routes (`/login`, `/register`) under `PublicOnlyRoute` from authenticated routes wrapped in `ProtectedRoute` + `AppLayout` (`/`, `/services*`, `/releases*`, `/runs/:runId`, `*`). `ProtectedRoute.tsx` renders `TableSkeleton` during restoration and uses `safeRedirectPath` (`lines 19-24`) rejecting non-leading-slash or protocol-relative `//` targets to prevent open redirects.
  - **State & HTTP Contracts:** Confirmed React Context (`AuthContext`, `ThemeContext`) + feature hooks (`useAsyncData`, `useRunExecution`) with zero fabricated Redux, Zustand, or React Query layers. `axios.ts:59-77` uses `baseURL: "/api"`, `withCredentials: true`, `timeout: 10_000`, and fires `auth:unauthorized` on 401 outside `/auth/login` and `/auth/register`; `contract.ts:9-18` validates payloads via `parseWithSchema` throwing `INVALID_SERVER_RESPONSE`.
  - **Theming & Component Split:** Confirmed `ThemeContext.tsx` persists `releaseproof_theme`, handles restricted `localStorage` safely, and toggles `.dark` + `colorScheme`; `index.css:1-50` defines `@custom-variant dark` and separate light/dark `--rp-*` tokens. Confirmed `components/ui/` houses reusable CVA/Radix primitives (`cn`, `@radix-ui/*`) while domain logic lives in feature folders (`components/runs/RunConfigurationDialog.tsx`, etc.).
