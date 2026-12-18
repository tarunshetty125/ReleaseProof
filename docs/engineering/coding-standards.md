# Coding Standards

**Document status:** Approved design  
**Implementation status:** Enforced  
**Verification status:** Strict TypeScript (`tsc --noEmit`), ESLint, Prettier, and workspace builds verified

## TypeScript

- Keep all approved strict options enabled, including indexed-access, exact-optional, override, return, catch-variable, and verbatim-module checks.
- Use `unknown` for untrusted/caught values and narrow safely.
- Avoid careless `any`, non-null assertions, unnecessary casts, and duplicated DTO interfaces.
- Use `import type` for type-only dependencies and discriminated unions for run/check states.
- Backend and contracts use ESM NodeNext with `.js` relative imports; frontend uses Vite/Bundler resolution.
- Do not silence compiler errors by excluding source or disabling checks.

## Runtime validation

Zod validates requests, frontend forms/responses, and environment configuration. TypeScript does not replace runtime parsing. Keep API DTOs separate from Mongoose entities/documents and map explicitly. See [ADR 0003](../architecture/decisions/0003-zod-runtime-validation.md).

## Organization

Follow [module boundaries](../architecture/module-boundaries.md). Use singular feature modules and plural API resources. Distinguish entities, documents, lean reads, inputs, and DTOs by responsibility rather than near-duplicate names.

Keep functions focused with explicit inputs/outputs and avoid hidden side effects. Do not add generic repositories, service classes, or folders solely for appearance.

## Errors and logging

Use typed `ApiError` and centralized middleware with stable approved codes. Do not expose raw stacks or invent error codes. Log request IDs, safe route/resource context, and failures without passwords, hashes, tokens, cookies, configuration values, request bodies, target bodies, or infrastructure secrets. Never swallow exceptions.

## Frontend

- Keep Axios in API modules and shared DTOs in contracts.
- Validate endpoint responses and narrow caught errors from `unknown`.
- Use typed props/events and preserve the approved loading, empty, error, and success states.
- Provide labels, focus handling, keyboard operation, contrast, text/icon statuses, and reduced-motion behavior.
- Do not add decorative controls, unsupported analytics, or fake data.

## Security

Scope owned queries by user, validate all external input, preserve target allowlisting/DNS pinning, and reject dangerous configuration. Never commit credentials or place backend secrets in frontend bundles.

## Git and documentation

Use small focused commits with `type(scope): summary` when the user explicitly authorizes a commit. Never run `git commit` or `git push` without explicit permission. Do not commit dependencies, build output, environment files, keys, or fabricated evidence.

Update canonical documentation when approved behavior changes. Follow the [definition of done](definition-of-done.md) and record only executed verification.
