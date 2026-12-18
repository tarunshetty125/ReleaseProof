# ADR 0002: Strict Full-Stack TypeScript

**ADR status:** Accepted — design  
**Implementation status:** Implemented  
**Verification status:** Verified via workspace `tsc --noEmit`, ESLint, contracts/server `tsc`, and Vite builds

## Context

Client and server share complex run/evidence contracts. JavaScript-only implementations cannot catch DTO/nullability drift at compile time, while production ESM resolution must remain deterministic.

## Decision

Use strict TypeScript in client, server, contracts, and tests; Node.js 24 LTS subject to compatibility verification; NodeNext backend modules; `.js` backend relative imports; `tsx` development; `tsc` production output; Vite client builds; and a compiled contracts package with declarations.

## Alternatives considered

- JavaScript throughout.
- JSDoc types.
- TypeScript frontend with JavaScript backend.
- Direct TypeScript execution in production.
- Duplicated client/server contracts.

## Consequences

Type mismatches are detected earlier and contracts have one public source. Contracts must build before consumers, Docker/CI build order is more involved, and strict implementation takes additional effort. Type safety does not validate network input at runtime; [ADR 0003](0003-zod-runtime-validation.md) remains necessary.

The accepted decision does not claim implementation or successful builds. Verification is recorded through [requirement traceability](../../engineering/requirement-traceability.md).
