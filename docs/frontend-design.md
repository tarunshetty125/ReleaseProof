# Frontend Design

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Passed for component, API, and browser checks; full WCAG compliance not claimed

## Implemented frontend architecture

The client uses three layers: centralized API modules with Axios and shared Zod response validation, reusable layouts/components and domain components, and page-level workflows with React Router. `AuthContext` owns only the public user/session state; other server data is fetched through `useAsyncData` with cancellation and stale-response protection.

Routes now include Overview, Services, Releases, Login, Registration, Service detail/edit, Release detail/edit, and Verification Run detail. Login and registration use the existing HTTP-only cookie session. `/api/auth/me` restores the session; 401 triggers logout, while 403 Origin errors do not.

Dashboard tiles are calculated from real pagination totals and status-filtered release requests. No global run totals, trends, fake charts, or hardcoded analytics are used. Demo presets only populate local target contracts and explicitly do not generate results.

Run creation uses a new idempotency key for intentional executions, reuses the key after a transport failure, follows 200/201/202/409 semantics, and polls running runs with a bounded deadline. Configuration is structurally validated in the client and fully validated by the server.

## Direction

ReleaseProof uses a light-first developer SaaS interface: near-white surfaces, thin neutral borders, restrained blue actions, Geist Sans/Mono, consistent 4px spacing, and minimal shadows. It takes inspiration from Vercel’s restraint, Linear’s hierarchy, and Stripe’s clarity without copying branding or layouts.

## Technology boundaries

React, Vite, strict TypeScript, Tailwind, shadcn/ui, Lucide, React Router, Axios, Zod, and Sonner are approved. API calls stay in `client/src/api`. Redux, TanStack Query, Recharts, and unnecessary animation libraries are excluded.

## Shell

- Expanded sidebar: 240px; collapsed: 64px.
- Navigation: Releases and Services only.
- Header: mobile trigger, route breadcrumbs, and user/logout menu.
- Below 1024px, navigation uses an accessible Sheet.
- No Settings, notification center, global search, or dead theme switcher.
- Dark mode is deferred until a complete theme can be verified.

## Routes

- `/` (`DashboardPage`), `/login`, `/register`
- `/releases`, `/releases/new`, `/releases/:releaseId`, `/releases/:releaseId/edit`
- `/services`, `/services/new`, `/services/:serviceId`, `/services/:serviceId/edit`
- `/runs/:runId`
- A not-found route

`/` renders the release readiness overview; brand assets use the cropped shield/rocket emblem (`client/src/assets/logo-mark.png`) and browser icon (`client/public/favicon.png`).

## Real summary data

Summary tiles may show total services, total releases, releases whose latest verification passed, and failed/error releases needing attention. Values come from API pagination totals and status-filtered requests. Do not show global run totals or trends because the API does not provide them.

## Verification presentation

Statuses use text and icons as well as color:

- Unverified: neutral
- Running: blue
- Passed: green
- Failed: red
- Error: amber

Run details show the release snapshot, execution timing, three check results, expected/actual HTTP or version evidence, and configuration findings by key/reason only. Configuration values are never displayed as stored evidence.

## Forms and run action

Release forms contain General, Verification Target, and Configuration Contract sections. Run configuration is entered for execution only, with a non-secret warning and safe demo loader. Transport retries reuse one idempotency key; intentional reruns use a new key.

Every server-driven view requires loading, empty, error, and success states. Invalid server responses must not be partially rendered.

## Accessibility and responsiveness

- WCAG AA contrast and visible focus.
- Programmatic labels and associated field errors.
- Keyboard-accessible dialogs, menus, navigation, and accordions.
- Focus trapping/restoration for overlays.
- Minimum 44px touch targets on touch layouts.
- No horizontal page overflow; tables become structured records on narrow screens.
- Respect reduced motion.
- Verify at 360, 768, 1024, and 1440px when implemented.

React Bits is limited to one verified free text treatment at most. If its current free status or dependencies are unsuitable, use a CSS fallback and document the substitution.
