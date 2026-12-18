# System Design

**Document status:** Approved design  
**Implementation status:** Implemented (Steps 1–10)  
**Verification status:** Verified locally and on hosted EC2/Atlas/HTTPS

## Purpose and scope

ReleaseProof executes health, version, and configuration checks for an owned release and persists the evidence behind a deterministic verdict. It does not deploy, roll back, continuously monitor, generate AI scores, or guarantee production safety.

## Architecture

```mermaid
flowchart LR
    Browser[Browser]
    Vite[Vite development server]
    Nginx[Nginx production proxy]
    API[Express modular monolith]
    Contracts[Shared Zod contracts]
    Mongo[(MongoDB development / Atlas production)]
    Demo[Internal demo routes]
    Target[Operator-approved public HTTPS targets]

    Browser -->|/api in development| Vite
    Vite --> API
    Browser -->|HTTPS| Nginx
    Nginx -->|/api| API
    API --> Contracts
    Browser -. typed contracts .-> Contracts
    API --> Mongo
    API --> Demo
    API --> Target
```

Nginx serves the compiled React client and proxies only `/api`. Internal demo routes remain within the Express monolith under `/internal/demo-targets/...` (`server/src/modules/demo/demo.routes.ts`, mounted only when `DEMO_TARGETS_ENABLED=true`) and are denied (`404`) by Nginx publicly.

## Responsibilities

- **Client:** routes, forms, client validation, API response validation, interaction state, and evidence rendering.
- **Server:** authentication, ownership, runtime validation, release policy, run lifecycle, probes, deterministic verdicts, and safe DTO mapping.
- **Database:** owned services/releases/runs, uniqueness, active-run exclusion, idempotency, indexes, and immutable completed evidence.
- **Contracts:** shared Zod schemas and inferred transport/domain types only; no application implementation details.

## Authentication and request lifecycle

Registration/login validates input, hashes or verifies bcrypt passwords, and issues a two-hour HS256 JWT in `releaseproof_session`. Cookies are HttpOnly and SameSite Strict, Secure in production. Mutations require exact `Origin === APP_ORIGIN`.

Authentication middleware verifies the token. Repositories scope owned resources by user ID. Unknown and unowned resources both return the approved 404 behavior.

## Release creation

1. Client selects an owned service and enters version, environment, target, and required configuration keys.
2. Server validates the shared request contract and service ownership.
3. Target policy validates normalized URL and operator allowlist.
4. The release is persisted with no current run; API status is `unverified`.
5. Configuration values are not part of the stored release.

## Verification lifecycle

1. Validate key/request structure and retrieve any existing idempotent run.
2. For a new key, validate configuration privacy and target policy.
3. Enforce one active run using the unique partial index.
4. Insert a running run with release snapshot, pending checks, lock token, and 30-second lease.
5. Execute health/version probes concurrently and configuration validation in memory.
6. Persist safe expected/actual evidence and configuration paths/reasons only.
7. Finalize once by run ID, active status, and original lock token.
8. Return 201; same-key retries return 200 completed or 202 running.

A different key during active execution returns 409. Full status behavior is canonical in [API](../api.md).

## Deterministic readiness

- Passed only when all three checks pass.
- Error when any check errors or the result set is incomplete/invalid.
- Otherwise, any failed check produces failed.
- Pending, missing, and unknown states never pass.

See [ADR 0004](decisions/0004-deterministic-readiness-engine.md).

## Evidence and recovery

Completed runs are immutable through the application. Editing a release affects future snapshots only. Configuration values, raw response bodies, password hashes, lock tokens, and lease fields never enter DTOs.

After a terminated previous single process, startup interrupts all of its running runs even when leases are unexpired. Ordinary recovery requires an expired lease and an atomic conditional transition. Startup recovery precedes traffic and active-index creation. Details live in [database](../database.md) and [guardrails](../implementation-guardrails.md).

## Deployment

Development uses Vite, `tsx`, local MongoDB, and contracts watchers. Production builds contracts, compiles the server to `server/dist`, serves client assets through Nginx, runs one nonroot backend on EC2, connects to Atlas over TLS, and uses DuckDNS with Let’s Encrypt. See [deployment](../deployment.md).

## Trust boundaries

- Browser ↔ Vite/Nginx.
- Nginx ↔ Express.
- Express ↔ MongoDB/Atlas.
- Express ↔ DNS and approved targets.
- Public `/api` ↔ internal `/internal` demo routes.
- EC2 ↔ DuckDNS, Atlas, and Let’s Encrypt.

## Limitations

One backend executor, three checks, allowlisted targets, synchronous manual execution, no server-side JWT revocation store, best-effort sensitive-key detection, and no cryptographic tamper protection against a privileged database administrator. See the [threat model](../security/threat-model.md).
