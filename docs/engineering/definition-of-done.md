# Definition of Done

**Document status:** Approved design  
**Implementation status:** Enforced  
**Verification status:** Verified across Steps 1–10 gates locally and hosted EC2/HTTPS/Atlas

A feature is complete only when all applicable gates pass. An accepted design or generated code is not completion evidence.

## Required gates

1. **Scope:** implements the approved requirement without unrelated P1 additions or invented behavior.
2. **Implementation:** follows module boundaries, has no dead controls, and preserves existing behavior.
3. **Types:** contracts, server, and client strict checks pass where affected; no careless `any` or disabled checks.
4. **Validation:** shared Zod schemas match canonical contracts and reject malformed input.
5. **Persistence:** ownership, indexes, DTO mapping, and sensitive-data boundaries are verified where applicable.
6. **Tests:** happy-path, invalid-input, error, and relevant regression tests run successfully.
7. **Errors:** expected API/UI failures use approved behavior without swallowed exceptions.
8. **Security:** auth, ownership, SSRF, privacy, and secret implications are reviewed against the [threat model](../security/threat-model.md).
9. **Frontend:** loading, empty, error, success, responsive, keyboard, and reduced-motion behavior are checked where applicable.
10. **Documentation:** canonical API/database/architecture/testing references are updated only for approved changes.
11. **Manual verification:** the actual workflow is exercised through the browser or API.
12. **Regression:** relevant existing suites are rerun.
13. **CI/deployment:** required CI jobs and any claimed hosted checks pass for the identified revision.
14. **Evidence:** commands, results, dates, and revisions are recorded honestly; no unexecuted coverage/build/deployment claims.

## Feature-specific gates

- Run changes require idempotency, concurrent execution, stale recovery, fencing, and immutability tests.
- Target changes require SSRF, DNS rebinding, IP pinning, TLS, redirect, timeout, and size-limit tests.
- Configuration changes require database/log privacy inspection.
- Schema changes require index safety and historical-evidence review.
- UI changes require responsive and accessibility checks.

See [testing strategy](testing-strategy.md) and [implementation guardrails](../implementation-guardrails.md).
