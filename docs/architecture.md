# ReleaseProof Architecture

**Document status:** Approved architecture  
**Implementation status:** Implemented (Steps 1–10)  
**Verification status:** Verified across contracts, unit/integration, Playwright E2E, isolated Docker, and hosted EC2/HTTPS/Atlas

ReleaseProof is a release-readiness and verification platform. Its tagline is **Evidence before exposure.** A passing verdict covers only the configured health, version, and configuration checks; it does not guarantee production safety.

## Documentation authority

1. Approved product scope and frozen architecture decisions.
2. Canonical contracts: [API](api.md), [database](database.md), [frontend design](frontend-design.md), [deployment](deployment.md), and [threat model](security/threat-model.md).
3. [System design](architecture/system-design.md), [module boundaries](architecture/module-boundaries.md), and accepted ADRs.
4. [Implementation guardrails](implementation-guardrails.md) and engineering standards.
5. Requirement traceability and assessment evidence.

A lower-level document must not silently change a canonical contract. Conflicts involving externally observable behavior require product-owner approval.

## Architecture documents

- [System design](architecture/system-design.md): runtime structure, lifecycles, deployment context, and Mermaid diagram.
- [Module boundaries](architecture/module-boundaries.md): responsibilities and dependency rules.
- [ADR 0001](architecture/decisions/0001-modular-monolith.md): modular monolith.
- [ADR 0002](architecture/decisions/0002-typescript-full-stack.md): strict full-stack TypeScript.
- [ADR 0003](architecture/decisions/0003-zod-runtime-validation.md): Zod runtime validation.
- [ADR 0004](architecture/decisions/0004-deterministic-readiness-engine.md): deterministic readiness evaluation.

## Target security

The dedicated target module owns canonical URL/allowlist policy, IP classification, DNS resolution, address pinning, and bounded HTTP(S) transport. Release save-time checks do not resolve DNS; connection-time transport repeats policy and DNS validation before every request. See [implementation guardrails](implementation-guardrails.md) and the [threat model](security/threat-model.md).

## Engineering references

- [Coding standards](engineering/coding-standards.md)
- [Definition of done](engineering/definition-of-done.md)
- [Testing strategy](engineering/testing-strategy.md)
- [Requirement traceability](engineering/requirement-traceability.md)
- [Implementation guardrails](implementation-guardrails.md)
- [Code0 activity index](assessment/code0-activity-log.md)

## Original documentation inventory

The original 11-file inventory is independently auditable as:

1. `docs/architecture.md`
2. `docs/api.md`
3. `docs/database.md`
4. `docs/testing.md`
5. `docs/deployment.md`
6. `docs/frontend-design.md`
7. `docs/codezero/activity-01-architecture.md`
8. `docs/codezero/activity-02-run-engine.md`
9. `docs/codezero/activity-03-ssrf-debugging.md`
10. `docs/codezero/activity-04-quality-review.md`
11. `docs/codezero/activity-05-test-generation.md`

Thirteen approved additions bring the final total to **24 Markdown files**.

## Assets

The Mermaid source in [system design](architecture/system-design.md) is canonical. `docs/assets/architecture.png` and `docs/assets/screenshots/` are optional asset locations only. They must not contain placeholders, fabricated screenshots, or broken-link targets. Empty asset directories need not be committed.
