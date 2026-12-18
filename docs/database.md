# Database Contract

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Verified via Mongoose index, ownership, concurrency, recovery, fencing, and Atlas persistence checks

MongoDB with Mongoose is canonical. Development uses `releaseproof_dev`; production Atlas uses `releaseproof_prod`; tests use isolated databases. No P0 hard-delete or migration framework is approved.

## Shared rules

- Strict Mongoose schemas and Zod transport validation are separate boundaries.
- Updates use validators.
- ObjectIds reference other collections and are serialized as strings by DTO mappers.
- Dates are BSON dates internally and UTC ISO strings in APIs.
- Controllers never return Mongoose documents.
- Configuration values, raw target response bodies, passwords, and plaintext secrets are not persisted.

## `users`

| Field                    | Type/rules                                     |
| ------------------------ | ---------------------------------------------- |
| `name`                   | Required trimmed string, 1–80 characters       |
| `email`                  | Required lowercase trimmed string, maximum 254 |
| `passwordHash`           | Required string, `select: false`               |
| `createdAt`, `updatedAt` | Automatic dates                                |

Indexes: unique `{ email: 1 }`.

Authentication repositories map Mongoose documents to internal records and public DTOs rather than exposing documents. Default queries exclude `passwordHash`; only the login credentials query selects it explicitly. `createIndexes()` is used non-destructively before startup accepts traffic, and duplicate-email database races map to the approved 409 response.

## `services`

| Field                    | Type/rules                               |
| ------------------------ | ---------------------------------------- |
| `owner`                  | Required ObjectId ref `users`            |
| `name`                   | Required trimmed string, 1–80 characters |
| `nameKey`                | Required lowercase normalized name       |
| `description`            | Optional trimmed string, maximum 300     |
| `createdAt`, `updatedAt` | Automatic dates                          |

Indexes: unique `{ owner: 1, nameKey: 1 }`; `{ owner: 1, createdAt: -1 }`.

One user owns many services; one service has many releases. Service repositories enforce `{ _id, owner }` for reads/updates and `{ owner }` for lists. Duplicate normalized names use `nameKey = name.trim().toLowerCase()`. Release reads use an aggregation that joins the owned service name without returning ownership or internal run fields.

Startup initializes indexes in this order before listening: user, service, then release. Initialization failure disconnects MongoDB and prevents the listener from starting. No destructive index synchronization or duplicate deletion is used.

## `releases`

| Field                         | Type/rules                                                 |
| ----------------------------- | ---------------------------------------------------------- |
| `owner`                       | Required ObjectId ref `users`                              |
| `service`                     | Required ObjectId ref `services`; immutable after creation |
| `version`                     | Required 1–50 characters; letters, digits, `.`, `_`, `-`   |
| `environment`                 | `development`, `staging`, or `production`                  |
| `target.baseUrl`              | Required string, maximum 2048                              |
| `target.healthPath`           | Required, default `/health`                                |
| `target.expectedHealthStatus` | Integer 200–399, default 200                               |
| `target.versionPath`          | Required, default `/version`                               |
| `target.versionField`         | Required, default `version`                                |
| `requiredConfigKeys`          | 1–20 unique safe dotted paths                              |
| `createdAt`, `updatedAt`      | Automatic dates                                            |

Indexes:

- Unique `{ owner: 1, service: 1, environment: 1, version: 1 }`
- `{ owner: 1, createdAt: -1 }`
- `{ owner: 1, service: 1, createdAt: -1 }`

`latestRun` and `verificationStatus` are derived, not stored. Releases cannot be edited during an active run. Configuration values are not stored on releases.

## `runs`

| Field                    | Type/rules                                                       |
| ------------------------ | ---------------------------------------------------------------- |
| `owner`                  | Required ObjectId ref `users`                                    |
| `service`                | Required ObjectId ref `services`                                 |
| `release`                | Required ObjectId ref `releases`                                 |
| `idempotencyKey`         | Required normalized UUID                                         |
| `status`                 | `running` or `completed`                                         |
| `verdict`                | `passed`, `failed`, `error`, or null while running               |
| `releaseSnapshot`        | Immutable release definition used for execution                  |
| `checks`                 | Three health/version/configuration entries; pending while active |
| `summary`                | `total`, `passed`, `failed`, `error`, `pending` counts           |
| `startedAt`              | Required date                                                    |
| `completedAt`            | Nullable date                                                    |
| `durationMs`             | Nullable nonnegative integer                                     |
| `leaseExpiresAt`         | Internal nullable date, not exposed                              |
| `lockToken`              | Internal nullable string, `select: false`                        |
| `createdAt`, `updatedAt` | Automatic dates                                                  |

Indexes:

- `{ release: 1, createdAt: -1 }`
- `{ owner: 1, createdAt: -1 }`
- Unique `{ release: 1, idempotencyKey: 1 }`
- Unique partial `{ release: 1, status: 1 }` with `{ status: "running" }`

No idempotency or run TTL is approved in P0.

### Release snapshot

Contains release ID, service ID, version, environment, complete target, and required configuration keys. It never contains configuration values.

### Check evidence

Common fields: `type`, `status`, controlled `code`, safe `message` up to 300 characters, and nonnegative `durationMs`.

- Health: `http.expectedStatus`, `http.actualStatus`.
- Version: `version.field`, `version.expected`, `version.actual`; actual is bounded to 128 characters.
- Configuration: `configuration.requiredKeys` and findings `{ key, reason }`; reason is `missing`, `empty`, `placeholder`, or `invalid_type`.

No arbitrary `Mixed` configuration document, raw body, or raw network error is stored.

## Lifecycle and integrity

- Startup initializes user, service, and release indexes, then reconciles previous running runs before creating run indexes.
- Insert runs as `running` with a release snapshot, pending checks, lock token, and 30-second lease.
- Finalization matches run ID, active status, and original lock token.
- Completed runs have no update/delete API or generic repository update path.
- Startup reconciliation interrupts every running run left by a terminated previous process, even if its lease is unexpired.
- Ordinary recovery requires an expired lease and an atomic conditional transition.
- One backend replica is required.

## Index safety

Startup connects, reconciles previous active runs, then creates/verifies indexes non-destructively before listening. If another unique index fails because existing data contains duplicates, startup fails without deleting or merging data. A reviewed migration is required; destructive automatic synchronization is prohibited.
