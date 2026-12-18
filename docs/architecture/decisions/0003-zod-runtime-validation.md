# ADR 0003: Zod Runtime Validation

**ADR status:** Accepted — design  
**Implementation status:** Implemented  
**Verification status:** Verified via 87 contract tests plus backend controller and client API validation tests

## Context

TypeScript types disappear at runtime. Requests, query parameters, environment variables, and frontend API responses remain untrusted, while Mongoose documents must not leak into public DTOs.

## Decision

Use shared Zod schemas and `z.infer` types in `@releaseproof/contracts`. Validate backend input at controller boundaries, frontend forms and responses, and server environment separately. Keep Mongoose schemas and API DTOs distinct.

## Alternatives considered

- TypeScript-only checks.
- Mongoose-only validation.
- Joi, Yup, or class-validator.
- Independently duplicated client/server schemas.

## Consequences

Runtime parsing and static types share one contract source. Invalid input follows centralized error handling and malformed server responses are not rendered. Zod remains a runtime dependency and schemas require behavioral contract tests.

Zod does not replace ownership, DNS/SSRF, privacy, or business-rule checks. Adding an API field or status still requires a canonical contract change in [API](../../api.md).
