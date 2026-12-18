# Module Boundaries

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Strict TypeScript, ESLint, module boundaries, and integration tests verified

## Dependency direction

```text
Routes → Controllers → Application services → Repositories → Mongoose models
```

Run services also orchestrate the readiness engine. The engine uses target-policy/DNS/HTTP modules but never Express or Mongoose.

## Ownership

| Module       | Responsibility                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| Auth         | Registration, login/logout, JWT creation/verification, password behavior                             |
| Users        | User persistence/lookup and safe user mapping                                                        |
| Services     | Owned service CRUD, normalization, and uniqueness                                                    |
| Releases     | Release policy, service ownership, edit restrictions, latest-run aggregation                         |
| Runs         | Idempotency, active execution, leases, recovery, finalization, history                               |
| Readiness    | Three checks, orchestration, deterministic verdicts                                                  |
| Targets      | URL/allowlist policy, DNS/IP validation, pinned requests, limits                                     |
| Validation   | Shared Zod transport contracts and typed controller-boundary parsing                                 |
| Repositories | Typed owner-scoped persistence; no Express or verdict logic                                          |
| Demo         | Deterministic internal demo scenarios (`/internal/demo-targets/...` gated by `DEMO_TARGETS_ENABLED`) |
| Utilities    | API errors, typed parsing, object paths, Mongoose error mapping                                      |
| Contracts    | Zod schemas and inferred DTO/domain types only                                                       |

## Required boundaries

- Controllers do not import models or contain readiness/business logic.
- Repositories do not import Express or calculate readiness.
- Services do not return Mongoose documents to controllers.
- Readiness and target modules do not persist data.
- Run repositories do not execute HTTP requests.
- Contracts import neither client nor server and contain no React, Express, Mongoose, browser, Node-only, or database code.
- Utilities do not import feature modules.
- UI components do not call Axios; pages/hooks use API modules and shared DTOs.
- Domain components are separate from shadcn primitives and client-only view types.

## Forbidden examples

- Service repositories importing run repositories to bypass release ownership.
- Release controllers constructing probes directly.
- Configuration checks writing to run models.
- Client code importing server models or environment configuration.
- Contracts importing Mongoose for ObjectId validation instead of string contracts.
- Generic repositories/services introduced without concrete duplication.

## Review rule

Every new dependency must preserve this direction and the [coding standards](../engineering/coding-standards.md). The [definition of done](../engineering/definition-of-done.md) requires boundary review and relevant regression checks.
