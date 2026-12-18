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

### Connectivity and lifecycle

`server/src/config/database.ts:24-39` calls `mongoose.createConnection(uri, { bufferCommands: false, autoIndex: false })` and optionally passes `serverSelectionTimeoutMS`. It awaits `connection.asPromise()`; on failure it closes the connection, logs `database_connection_failed` with the error name, and rethrows.

The returned `DatabaseManager` exposes `state()`, `ping()`, and idempotent `disconnect()`. `ping()` requires `readyState === 1` and a defined `db`, then runs `db.admin().ping()`, returning false for disconnected state or any ping exception. Disconnect caches one close promise. `server/src/server.ts` explicitly creates feature indexes during startup rather than relying on Mongoose `autoIndex`.

### Run schema and indexes

`server/src/modules/run/run.model.ts` defines strict, timestamped `runs` documents with owner/service/release ObjectIds, lowercase/trimmed idempotency key, `running|completed` status, nullable passed/failed/error verdict, release snapshot, three check evidence shapes, summary, timestamps/duration, lease expiry, and `lockToken` with `select: false`.

The summary counts are constrained to 0–3 with `total` default 3. Health expected status is 200–399; check code max 64 and message max 300; version expected max 50 and actual max 128; configuration finding keys max 128 and reasons are missing/empty/placeholder/invalid_type.

Indexes at `run.model.ts:155-161` are:

- `{ release: 1, createdAt: -1 }`
- `{ owner: 1, createdAt: -1 }`
- unique `{ release: 1, idempotencyKey: 1 }`
- unique `{ release: 1, status: 1 }` with `partialFilterExpression: { status: "running" }`

These support idempotency and at most one running run per release.

### Owner-scoped queries

`run.repository.ts` uses `{ owner, release, idempotencyKey }` for replay and `{ _id: runId, owner }` for retrieval. `findActiveByRelease` intentionally scopes by release/running status because active execution is per release. Creation stores owner, service, release, snapshot, pending checks, lock token, and lease.

`release.repository.ts` converts IDs with `Types.ObjectId`. `findById` aggregates only after matching both release `_id` and `owner`; update uses `{ _id: releaseId, owner: ownerId }`. List filters include owner plus optional service/environment and regex-escaped version search. Aggregation joins service and the latest run, derives `unverified`/`running`/verdict status, projects safe fields, and applies status filter/sort/skip/limit. Release status is derived from latest-run data rather than maintained by a separate status write.

### Atomic updates and concurrency

- `createRunning` relies on the unique indexes. `run.service.ts` catches Mongo duplicate-key `11000`, re-reads the idempotent record, and otherwise maps an active-run race to 409.
- `finalizeRunning` uses one `findOneAndUpdate` filter containing `_id`, `owner`, `status: "running"`, and the original `lockToken`. Only that executor can set completed evidence and unset lock/lease fields; `returnDocument: "after"` and `runValidators: true` are used.
- `reclaimExpired` first reads the record, then conditionally updates only matching `_id`, owner, running status, and `leaseExpiresAt <= now`. It writes `RUN_INTERRUPTED` error evidence and removes lease/lock fields, so an old executor's later finalize no longer matches.
- `recoverInterruptedAtStartup` finds running records and performs an `updateOne` by `_id` plus still-running status for each, counting only `modifiedCount === 1`. Startup invokes recovery before run index creation and before listening.
- Release updates use `findOneAndUpdate` with owner scope, post-update document return, and validators. `release.model.ts` adds a unique owner/service/environment/version index plus owner/created and owner/service/created indexes.

## Relevant Source Files

- `server/src/config/database.ts`
- `server/src/modules/run/run.model.ts`
- `server/src/modules/run/run.repository.ts`
- `server/src/modules/release/release.repository.ts`
- `docs/database.md`

## Independent Verification Method

1. Inspect `server/src/config/database.ts` and `server/src/server.ts` (`lines 70-82`) to confirm Mongoose connection options, ping/disconnect behavior, and startup index/recovery order.
2. Inspect `run.model.ts` (`lines 100-167`), `release.model.ts` (`lines 18-57`), `run.repository.ts` (`lines 10-176`), and `release.repository.ts` (`lines 40-183`) to verify indexes, owner scopes, aggregation stages, atomic fencing, and interrupted-run recovery.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-16-database-interactions.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across connection setup, Mongoose schemas, indexes, and atomic updates:
  - `database.ts:24-74` uses isolated `createConnection(uri, { bufferCommands: false, autoIndex: false })`, logs only `errorName` on connect failure before closing/rethrowing, checks `readyState === 1` in `ping()`, and deduplicates `disconnect()`.
  - `run.model.ts:129-161` declares strict collection `"runs"`, `lockToken: { select: false }`, and all **4** indexes: `{ release: 1, createdAt: -1 }`, `{ owner: 1, createdAt: -1 }`, unique `{ release: 1, idempotencyKey: 1 }`, and partial unique `{ release: 1, status: 1 }` (`status: "running"`). `release.model.ts:49-51` matches all **3** indexes and strict schema bounds.
  - `release.repository.ts:44-183` consistently casts `Types.ObjectId` with `owner` filters, escapes regex search characters, joins `services` and latest `runs` via `$lookup`, and derives `verificationStatus` rather than storing duplicate state. `run.repository.ts` matches `finalizeRunning` token fencing (`_id`, `owner`, `status: "running"`, `lockToken` with `$unset`), `reclaimExpired` (`leaseExpiresAt: { $lte: now }`), and startup `recoverInterruptedAtStartup` running prior to index creation (`server.ts:77-78`), aligning with `APP-OBS-01`.
