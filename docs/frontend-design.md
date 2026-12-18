# Frontend Design

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Passed for component, API, light/dark themes, and browser checks across six viewports; full WCAG compliance not claimed

## Implemented frontend architecture

The client uses three layers: centralized API modules with Axios and shared Zod response validation, reusable shadcn/ui and domain components, and page-level workflows with React Router. `AuthContext` owns only the public user/session state; `ThemeContext` owns light/dark theme persistence (`localStorage["releaseproof_theme"]`, `.dark` root class); and server data is fetched through `useAsyncData` with cancellation and stale-response protection.

Routes include Overview, Services, Releases, Login, Registration, Service detail/edit, Release detail/edit, Verification Run detail, and a styled 404 screen. Login and registration use the existing HTTP-only cookie session. `/api/auth/me` restores the session; 401 triggers logout, while 403 Origin errors do not.

Dashboard tiles, the proportional readiness distribution bar, and the recent verification activity feed are calculated solely from real pagination totals, status-filtered release requests, and `latestRun` fields. No global run totals, trends, fake charts, or hardcoded analytics are used. Demo presets only populate local target contracts and explicitly do not generate results.

Run creation uses a new idempotency key for intentional executions, reuses the key after a transport failure, follows 200/201/202/409 semantics, and polls running runs with a bounded deadline. Configuration is structurally validated in the client and fully validated by the server.

## Direction

ReleaseProof uses a restrained engineering SaaS visual system in both light (`#fafafa` / `#ffffff`) and dark (`#09090b` / `#111114`) modes: crisp neutral surfaces, hairline borders, Cobalt Blue actions (`#2563eb`) with accessible foreground text tokens (`--rp-primary-text`), Geist Sans/Mono typography, consistent 4px spacing, and minimal shadows.

## Technology boundaries

React 19, Vite 8, strict TypeScript, Tailwind CSS v4, shadcn/ui component primitives (built atop Radix Dialog, DropdownMenu, Tooltip, and Slot without duplicate UI libraries), Lucide React icons, React Router, Axios, Zod, and Sonner are used. API calls stay in `client/src/api`. Redux, TanStack Query, and charting libraries are excluded.

## Shell

- Expanded desktop sidebar: `256px` (`w-64`); collapsed: `64px` (`w-16`) with accessible tooltips.
- Navigation strictly reflects real routes: **Workspace** (`Overview`, `Releases`, `Services`) and **Quick actions** (`New release`, `New service`), paired with user avatar summary and log out.
- Header: mobile Sheet trigger, breadcrumb trail (`Breadcrumb*`), persistent light/dark `ThemeToggle`, and account `DropdownMenu`.
- Below `1024px`, navigation uses an accessible Radix `Sheet` drawer (`Open navigation` / `Close navigation`).
- No invented Settings, Activity, or Targets routes or non-functional controls.

## Routes

- `/` (`DashboardPage`), `/login`, `/register`
- `/releases`, `/releases/new` (optional `?serviceId=` preselection), `/releases/:releaseId`, `/releases/:releaseId/edit`
- `/services`, `/services/new`, `/services/:serviceId`, `/services/:serviceId/edit`
- `/runs/:runId`
- `*` (`NotFoundPage`)

Brand assets render through [BrandMark](../client/src/components/common/BrandMark.tsx) using `client/src/assets/logo-mark.png` and browser icon `client/public/favicon.png`.

## Real summary data & verification presentation

- **Overview (`DashboardPage`):** Displays real total `Services`, total `Releases`, `Passing latest checks`, `Needs attention`, clickable `Readiness distribution` status buckets, `Recent verification activity` links to runs, and `Recent releases`.
- **Service detail (`ServiceDetailPage`):** Shows service metadata with copyable Service ID plus real `/api/releases?serviceId=...` entries.
- **Release detail (`ReleaseDetailPage`):** Organizes target contracts (`Target contract`, `Required configuration`) and `Probe preview` tabs alongside `Latest verification`.
- **Verification statuses** always combine icon, text label, and color (`Unverified`, `Running`, `Passed`, `Failed`, `Error`, `Pending`).
- **Run details (`RunDetailPage`):** Shows `Overall verdict` check counters, semantic-accented `CheckResultCard` evidence (`health`, `version`, `configuration`), copyable Run ID, and immutable target snapshot metadata without ever storing or showing raw secrets or HTTP response payloads.

## Accessibility and responsiveness

- Light and dark semantic contrast tokens verified with automated `@axe-core/playwright` (`wcag2a`, `wcag2aa`) scans showing zero violations across tested routes.
- Programmatic form labels, `Alert` error summaries, `Tabs` keyboard arrow navigation, focus-trapped `Dialog`/`Sheet` overlays restoring focus on `Escape`, and `prefers-reduced-motion` animation overrides.
- Zero horizontal page overflow verified across six viewport sizes (`360×800`, `390×844`, `768×1024`, `1024×768`, `1440×900`, `1920×1080`), with tables transitioning cleanly to mobile stacked rows below `768px`.
