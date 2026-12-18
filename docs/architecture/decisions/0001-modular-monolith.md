# ADR 0001: Modular Monolith

**ADR status:** Accepted — design  
**Implementation status:** Implemented  
**Verification status:** Verified in monolith integration, E2E, Docker, and EC2 runtime

## Context

ReleaseProof is a small assessment application with related auth, release, and verification workflows, a strict deadline, and one supported readiness executor. Independent scaling and deployment are unnecessary.

## Decision

Use one Express modular monolith with explicit internal boundaries. Controlled demo targets are internal routes in the same process. Production runs one backend replica.

## Alternatives considered

- Microservices by domain.
- Separate readiness-worker service.
- Serverless functions.
- Queue-based distributed execution.

These add operational and concurrency complexity without a P0 requirement.

## Consequences

Local development, testing, transactions of synchronous function calls, and deployment remain simple. There is no service coordination or distributed queue. The application cannot independently scale modules or use multiple executors, and startup recovery assumes the previous process has terminated. Internal boundaries require review because runtime service isolation does not exist.

See [system design](../system-design.md) and [module boundaries](../module-boundaries.md).
