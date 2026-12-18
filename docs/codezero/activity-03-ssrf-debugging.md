# Code0 Activity 03: SSRF Debugging

**Activity status:** Planned  
**Implementation status:** Not started  
**Verification status:** Not started

## Planned objective

Diagnose real target-security failures without weakening URL, DNS, IP, TLS, redirect, timeout, or response-size tests.

## Actual activity record

- **Date:** Not recorded
- **Actual prompt/task:** Not recorded
- **Code0 context/version:** Not recorded
- **Files inspected:** Not recorded
- **Files changed:** Not recorded
- **Code0 findings:** Not recorded
- **Independent findings:** Not recorded
- **Actions taken:** Not recorded
- **Verification performed:** Not recorded
- **Tests performed:** Not recorded
- **Actual outcome:** Not recorded
- **Remaining limitations:** Not recorded
- **Evidence/source revision:** Not recorded

No real SSRF/target-security debugging session was performed. No failing output, defect, fix, or regression-test result is claimed.

## Related source investigation — not debugging completion evidence

This section records the target-security portion of the user's consolidated QA request on 2026-12-18. It does not change the Planned status of the SSRF debugging activity.

- **Actual related task:** Investigate network errors and unexpected exceptions as part of QA Tests 3, 5, and 6, then record the response in `docs/codezero`.
- **Code0 context:** CodeZero VS Code extension; user-reported model Kimi 3.1 Pro.
- **Files inspected:** `server/src/modules/target/target.policy.ts`, `target.url.ts`, `target.dns.ts`, `target.ip.ts`, `target.errors.ts`, `target.http.ts`, `server/src/modules/readiness/health.check.ts`, `version.check.ts`, and `server/tests/integration/target-http.test.ts`.
- **Documentation changed:** This related-investigation section only; no target implementation or security test was changed.
- **Initial analysis revision:** `e5cd266ccedff9556f53022a51ccbc8ec68c077d`.
- **Documentation checkout revision:** `77abc4d35f16a621f7d6baf784f28bff210d5f4e`.

### Source-backed observations

1. `target.policy.ts` rebuilds final target URLs and applies target policy before transport.
2. `target.dns.ts` resolves and validates target addresses; `target.ip.ts` classifies IP addresses.
3. `target.http.ts` uses Node `http`/`https`, pins the validated resolved address through a custom lookup, and preserves the original TLS hostname/SNI for HTTPS. _(Independently verified against `target.http.ts`, `target.dns.ts`, `target.ip.ts`, `target.url.ts`, `health.check.ts`, and `version.check.ts` during final assessment review.)_
4. The transport has a default 4-second deadline and 64-KB raw/decoded body limits. It accepts identity, gzip, and deflate encodings.
5. Redirects are not automatically followed. Health can inspect an allowed redirect response as a status result; version transport rejects redirects.
6. Socket, TLS, stream, decoding, timeout, and policy failures are normalized to `TargetError` codes.
7. `health.check.ts` maps timeout, DNS, network, response-size, redirect, and encoding failures to failed check evidence. `TARGET_NOT_ALLOWED` becomes `TARGET_BLOCKED` with status `error`; non-`TargetError` exceptions become execution errors.

### Error-handling distinction

A network failure is not automatically an overall verdict `error`: timeout/DNS/network failures normally create failed checks, and the final verdict is calculated from the complete check set. A blocked target creates an error check. This distinction was verified from `health.check.ts` and `readiness.verdict.ts`, not inferred from documentation.

### Verification boundary

`server/tests/integration/target-http.test.ts` contains checked-in cases for certificate handling, redirects, timeouts, body limits, DNS pinning, and HTTP behavior. Those tests were not executed during this investigation. No external target was contacted, no SSRF bypass was attempted, and no failing security test was reproduced.

Real failing output and its source must be recorded if this activity occurs. See [activity index](../assessment/code0-activity-log.md).
