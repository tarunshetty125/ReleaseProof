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

### Authentication rate limits

`server/src/config/env.ts:39-52` defines all defaults and accepted ranges:

| Symbol                               |                  Default |     Allowed parsed value |
| ------------------------------------ | -----------------------: | -----------------------: |
| `AUTH_REGISTER_RATE_LIMIT_MAX`       |                     `20` |           Integer 1–1000 |
| `AUTH_REGISTER_RATE_LIMIT_WINDOW_MS` |    `3600000` ms (1 hour) | Integer 1000–86400000 ms |
| `AUTH_LOGIN_RATE_LIMIT_MAX`          |                     `10` |           Integer 1–1000 |
| `AUTH_LOGIN_RATE_LIMIT_WINDOW_MS`    | `900000` ms (15 minutes) | Integer 1000–86400000 ms |

`server/src/middleware/rateLimits.ts` passes these as `windowMs` and `limit`, emits `standardHeaders: "draft-8"`, disables legacy headers, and raises `429 RATE_LIMITED` from its handler.

### Incoming payload limit

`server/src/app.ts:36` configures `express.json({ limit: "32kb", type: "application/json" })`. Body-parser's `entity.too.large` becomes `413 PAYLOAD_TOO_LARGE`; malformed JSON becomes `400 MALFORMED_JSON` in `server/src/middleware/errorHandler.ts`. This 32 KB request-body limit is distinct from the 64 KiB target-response limit below.

### Run lease and fixed counts

`server/src/modules/run/run.repository.ts:10` defines `LEASE_MS = 30_000` ms (30 seconds). `createRunning` sets `leaseExpiresAt` to `startedAt.getTime() + LEASE_MS` at lines 110-126. The same method initializes `summary.total` to 3 and pending to 3; interruption writes error 3 and pending 0. `reclaimExpired` only matches `leaseExpiresAt <= now` at lines 149-159.

### Target HTTP response caps

`server/src/modules/target/target.http.ts` defines:

- `DEFAULT_TIMEOUT_MS = 4000` (line 18), overridable by `options.timeoutMs`. The timer starts before DNS resolution, so it covers DNS plus connection/response processing.
- `DEFAULT_MAX_BODY_BYTES = 64 * 1024 = 65,536` bytes (line 19), overridable by `options.maxBodyBytes`.
- `rawBytes` must remain `<= maxBodyBytes` (lines 55-58).
- `decodedBytes` must also remain `<= maxBodyBytes` (lines 69-76), bounding decompressed output as well as compressed/raw input.
- Allowed encodings are exactly `identity`, `gzip`, and `deflate` (line 48); `bodyLimitError()` reports the 64 KB default text.
- Redirect classification is status `>= 300 && < 400` (line 172); missing status falls back to `0` at line 171.

### Configuration input Zod constraints (`packages/contracts/src/run.ts`)

`jsonValueSchema` permits string, number, boolean, null, arrays, or string-keyed records recursively. `configurationStructureSchema` enforces:

- Compact `JSON.stringify(value)` UTF-8 size `<= 16 * 1024 = 16,384` bytes (lines 80-86).
- Maximum nesting depth `8`; `inspect` starts at depth 1 and rejects `> 8` (lines 45-64,87-92).
- Maximum `200` recursively counted keys (lines 93-97).
- Dangerous segments `__proto__`, `prototype`, and `constructor`, plus sensitive-name pattern `password|secret|token|apikey|privatekey|credential|connectionstring` after lowercase/non-ASCII-letter normalization (lines 34-37,45-77).
- `createRunRequestSchema` is strict and permits only top-level `configuration` (lines 110-114). `configurationInputSchema` adds the sensitive inspection used by the run service (lines 102-108).

`idempotencyKeySchema` is UUID; `runParamsSchema` is strict and uses the imported 24-hex `objectIdSchema`. `releaseSnapshotSchema` is strict; version is 1–50 characters and it reuses the target/required-key schemas.

### Evidence and DTO Zod constraints

From `packages/contracts/src/run.ts:130-198` and its directly reused contracts:

- `resultBase`: code 1–64 characters, message max 300, integer `durationMs >= 0`; strict object and `checkStatusSchema` (`pending`, `passed`, `failed`, `error`).
- Health: `expectedStatus` integer 200–399; `actualStatus` integer or null; strict nested object.
- Version: field 1–64, expected 1–50, actual max 128 or null; strict nested object.
- Configuration: findings are `{ key: string max 128, reason }`; reason is `missing`, `empty`, `placeholder`, or `invalid_type`. No separate findings-array maximum is declared here.
- Imported target schema: base URL max 2048; health/version paths min 1 with `/health` and `/version` defaults; expected status integer 200–399/default 200; version field 1–64/default `version`; strict object.
- Imported required keys: 1–20 unique keys; each trimmed max 128 with dotted alphanumeric/underscore/hyphen segments and the dangerous/sensitive-key exclusions.
- `runDtoSchema`: strict object; `checks` array length exactly 3; started/completed timestamps use ISO datetime, with completion nullable; duration is a nonnegative integer or null; verdict is passed/failed/error/null.
- `runSummarySchema`: `total` literal 3 and each passed/failed/error/pending count integer 0–3.
- `runResponseSchema`: strict `{ data: { run } }` envelope, with a strict run object.

No numeric minimum is stated for `resultBase.message`, health `actualStatus` beyond integer/null, configuration finding `key` beyond maximum 128, or version `actual` beyond maximum 128; those should not be strengthened in an explanation without additional evidence.

## Relevant Source Files

- `server/src/config/env.ts`
- `server/src/app.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/target/target.http.ts`
- `packages/contracts/src/run.ts`
- `packages/contracts/src/release.ts`

## Independent Verification Method

Audit **100%** of Code0's stated file paths, symbol names, numeric limits, Zod rules, and error mappings against all 6 cited files (`server/src/config/env.ts`, `server/src/app.ts`, `server/src/modules/run/run.repository.ts`, `server/src/modules/target/target.http.ts`, `packages/contracts/src/run.ts`, `packages/contracts/src/release.ts`) plus `server/src/middleware/rateLimits.ts` and `errorHandler.ts`, flagging even a single misquoted constant or ungrounded constraint.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-24-verify-citations-claims.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently audited 100% of numerical limits, field constraints, and source citations with zero discrepancies:
  - **Rate limits & payload size (`env.ts:39-52`, `rateLimits.ts:11-21`, `app.ts:36`):** Register defaults `20` / `3600000` ms, login defaults `10` / `900000` ms, bounds `1..1000` and `1000..86400000`, `standardHeaders: "draft-8"`, `429 RATE_LIMITED`, and incoming `"32kb"` JSON limit (`413 PAYLOAD_TOO_LARGE` / `400 MALFORMED_JSON`) match verbatim.
  - **Run lease & probe caps (`run.repository.ts:10,110-159`, `target.http.ts:18-19,48,55-76,171-172`):** `LEASE_MS = 30_000`, `summary.total = 3`, `DEFAULT_TIMEOUT_MS = 4000` (started pre-DNS), `DEFAULT_MAX_BODY_BYTES = 64 * 1024 = 65,536` enforced on both `rawBytes` and `decodedBytes`, `identity`/`gzip`/`deflate` codec list, and `300..399` redirect check match exact line numbers.
  - **Zod contract constraints (`contracts/src/run.ts:34-198`, `contracts/src/release.ts:15-49`):** Compact JSON cap `16 * 1024 = 16,384` bytes, max depth `8` (starting depth `1`), max `200` keys, dangerous keys (`__proto__`, `prototype`, `constructor`), sensitive regex pattern, `configurationInputSchema` vs strict `createRunRequestSchema`, required keys `1..20` unique max `128`, exact `checks` length `3`, and explicit avoidance of over-claiming unstated minimums (`resultBase.message`, `actual`, finding `key`, findings length) match verbatim.
