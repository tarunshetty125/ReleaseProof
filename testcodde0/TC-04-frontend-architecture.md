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

_Blocked — not yet executed in the Code0 VS Code Extension UI._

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

Inspect `client/src/routes/AppRoutes.tsx`, `AuthContext.tsx`, `ThemeContext.tsx`, and `api/axios.ts` to verify no nonexistent stores (e.g., Redux or React Query) are claimed.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-04-frontend-architecture.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
