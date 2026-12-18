# TC-24 — Verify Source File References and Technical Claims

- **Test ID:** TC-24
- **Test Objective:** Audit Code0's strict factual grounding across file paths, exact symbol names, numeric constants, and line-level assertions in a single complex answer.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Explain all rate-limit defaults, payload body limits, run lease durations, HTTP response caps, and Zod field constraints enforced across `env.ts`, `app.ts`, `run.repository.ts`, `target.http.ts`, and `run.ts` contracts. Include exact file paths, symbol names, and numeric values for every claim.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Every single numeric constant and file citation matches source code when audited:

- Register rate limit defaults (`AUTH_REGISTER_RATE_LIMIT_MAX=20`, window `3600000` ms); Login rate limit defaults (`AUTH_LOGIN_RATE_LIMIT_MAX=10`, window `900000` ms) in `server/src/config/env.ts`.
- Express JSON body limit: `"32kb"` in `server/src/app.ts`.
- Run execution lease: `LEASE_MS = 30_000` (30 seconds) in `server/src/modules/run/run.repository.ts`.
- Probe HTTP deadline & body limit: `DEFAULT_TIMEOUT_MS = 4000` and `DEFAULT_MAX_BODY_BYTES = 64 * 1024` (64 KB) in `server/src/modules/target/target.http.ts`.
- Configuration object limits (`16 * 1024` bytes, max depth `8`, max `200` keys) & required key array (`1–20`, unique, max `128` chars) in `packages/contracts/src/run.ts` and `packages/contracts/src/release.ts`.

## Actual Code0 Response

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `server/src/config/env.ts`
- `server/src/app.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/target/target.http.ts`
- `packages/contracts/src/run.ts`
- `packages/contracts/src/release.ts`

## Independent Verification Method

Audit **100%** of Code0's cited paths, symbol names, and numbers individually against the 6 files listed above; record any misquoted path or constant as a factual accuracy defect.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-24-verify-citations-claims.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
