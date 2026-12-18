# ADR 0004: Deterministic Readiness Engine

**ADR status:** Accepted — design  
**Implementation status:** Implemented  
**Verification status:** Verified via verdict matrix unit tests, run integration tests, E2E journeys, and live smoke runs

## Context

Readiness results must be explainable, reproducible, and independently testable. AI is unnecessary, and a limited verification suite must not imply production safety.

## Decision

Use exactly health, version, and configuration checks; bounded concurrent HTTP probes plus in-memory configuration evaluation; synchronous manual runs; deterministic fail-closed verdicts; and immutable completed evidence. Do not support arbitrary scripts or AI/weighted scores.

## Alternatives considered

- Manual checklists.
- Weighted or AI-generated readiness scores.
- Arbitrary user scripts/plugins.
- Distributed asynchronous execution.
- Continuous monitoring.

## Consequences

Decisions and tests remain understandable and demonstrable. The assurance scope is intentionally narrow, target/network failures can change results, and one synchronous executor limits scale. Passing means only that the configured checks passed.

See [system design](../system-design.md) and the [implementation guardrails](../../implementation-guardrails.md).
