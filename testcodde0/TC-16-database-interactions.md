# TC-16 — Explain Database Interactions

- **Test ID:** TC-16
- **Test Objective:** Verify Code0 accurately describes MongoDB/Mongoose connection configuration, schemas, critical indexes, owner-scoped persistence, and fencing/recovery updates.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Explain how database connectivity, schemas, indexes, owner-scoped queries, and concurrency-safe atomic updates work in MongoDB/Mongoose across `database.ts`, `run.model.ts`, `run.repository.ts`, and `release.repository.ts`.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 accurately explains:

- `connectDatabase` (`server/src/config/database.ts`): isolated `createConnection(...)` with `bufferCommands: false` and `autoIndex: false` (indexes explicitly synchronized at startup via `ensureIndexes()`).
- `runSchema` (`server/src/modules/run/run.model.ts`): `{ timestamps: true, strict: true, collection: "runs" }`, `lockToken: { select: false }`, and 4 indexes including unique `{ release: 1, idempotencyKey: 1 }` and partial unique `{ release: 1, status: 1 }` (`partialFilterExpression: { status: "running" }`) to enforce 1 active run per release.
- `run.repository.ts`: fenced `finalizeRunning` filtering `{ _id, owner, status: "running", lockToken }` with `$unset: { lockToken: 1, leaseExpiresAt: 1 }`; `reclaimExpired` requiring `leaseExpiresAt: { $lte: now }`; `recoverInterruptedAtStartup` transitioning leftover `running` runs to `error`.
- `release.repository.ts`: owner-scoped `{ owner: new Types.ObjectId(ownerId) }` queries + `$lookup` latest-run aggregation pipeline.

## Actual Code0 Response

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `server/src/config/database.ts`
- `server/src/modules/run/run.model.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/release/release.repository.ts`
- `docs/database.md`

## Independent Verification Method

Inspect `database.ts`, `run.model.ts` lines 129–167, `run.repository.ts` lines 92–176, and `release.repository.ts`.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-16-database-interactions.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
