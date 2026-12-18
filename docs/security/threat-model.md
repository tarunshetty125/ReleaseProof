# Threat Model

**Document status:** Approved design  
**Implementation status:** Implemented  
**Verification status:** Security controls verified via SSRF/DNS/TLS/pinning/auth tests, Docker isolation, and live HTTPS checks

## Assets and boundaries

Assets include user accounts/password hashes, JWT secrets/sessions, owned services/releases/runs, evidence, in-memory configuration, Atlas credentials, EC2/DuckDNS/TLS credentials, and internal network access.

Trust boundaries are browser ↔ Vite/Nginx, Nginx ↔ Express, Express ↔ MongoDB/Atlas, Express ↔ DNS/targets, public `/api` ↔ internal `/internal`, and EC2 ↔ external providers.

## Threats and controls

| Threat                        | Required controls                                                                                                       | Verification                                     |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Credential attacks            | bcrypt cost 12, 12–72 UTF-8-byte passwords, generic login errors, finite rate limits                                    | Byte-boundary, login, and injected-limit tests   |
| JWT theft/tampering           | HS256-only verification, issuer/audience/expiry, HttpOnly/Secure production cookies, two-hour lifetime                  | Tamper/expiry/attribute tests                    |
| CSRF/login CSRF               | SameSite Strict, exact Origin, Fetch Metadata, JSON content type, same-origin proxying                                  | Missing/wrong/correct Origin tests               |
| IDOR                          | Owner in every resource query; 404 for unowned resources                                                                | Two-user resource tests                          |
| SSRF/DNS rebinding            | Exact allowlist, canonical URL checks, all-address validation, IP pinning, HTTPS 443, no redirects                      | Alternate IP, mixed DNS, pinning, redirect tests |
| TLS interception              | Original Host/SNI, chain and hostname verification                                                                      | Invalid chain/hostname tests                     |
| Resource exhaustion           | Four-second total probes, 64 KB responses, body limits, active-run guard, rate limits                                   | Slow-phase and streamed-overflow tests           |
| Configuration exposure        | Sensitive/dangerous key rejection, memory-only values, path/reason evidence only                                        | Database/log inspection                          |
| Injection/prototype abuse     | Zod, strict schemas, safe object paths, dangerous-key rejection                                                         | Malformed and prototype-key tests                |
| Log disclosure                | Structured allowlisted context, no bodies/cookies/secrets/raw responses                                                 | Log inspection and request-ID tests              |
| Evidence tampering/races      | Unique indexes, lock-token finalization, conditional recovery, no update/delete API                                     | Concurrency/fencing/immutability tests           |
| Container/deployment exposure | Nonroot runtime, production dependencies, closed backend/DB/dev ports, Atlas TLS/IP allowlist, Nginx `/internal` denial | Image, network, and hosted checks                |
| Secret leakage                | Environment-only secrets, restricted EC2 files, no secrets in Git/client/images/docs                                    | Repository/image/bundle inspection               |
| False readiness assurance     | Fail-closed verdicts and limited-check disclaimer                                                                       | Verdict matrix and UI review                     |

## Authentication implementation defaults

Registration and login use centralized configurable limits of 20 requests/IP/hour and 10 requests/IP/15 minutes respectively. These are implementation defaults, not product-owner-approved numeric contracts. Tests inject smaller limits and verify the standard 429 envelope.

Logout clears the cookie with matching HttpOnly, Secure-by-environment, SameSite Strict, and Path attributes. It is safe to repeat without a valid session, but a copied JWT remains valid until expiry because no server-side revocation store exists.

## Target-security implementation details

`ipaddr.js` provides maintained IPv4/IPv6 parsing. Classification rejects the documented private/reserved ranges, mapped/transition forms, and uncertain results. DNS resolution validates every answer before selecting one; the actual socket uses a pinned lookup rather than an independent DNS lookup. TLS uses the original Host/SNI and checks the certificate against the original hostname.

Transport tests use generated local CA fixtures and real HTTPS listeners on an unprivileged port. Public production policy still requires port 443; no test-only port bypass exists. Tests exercise pinning, SNI, certificate failure, hostname mismatch, redirects, fixed headers, single-resolution behavior, timeouts, and raw/decompressed body limits. Save-time release validation does not perform DNS resolution; connection-time transport and readiness orchestration execute DNS validation, IP pinning, TLS verification, four-second probe deadlines, and 64 KB response limits prior to completion.

## Residual risks

- Logout does not revoke a copied JWT before expiry.
- Sensitive-key detection is best-effort, not complete secrets scanning; configuration remains in backend memory during evaluation.
- Operator allowlist/proxy mistakes can weaken isolation.
- IP rate limits are not complete abuse prevention.
- One backend replica limits availability and does not support rolling multi-executor recovery.
- Application immutability does not stop a privileged database administrator.
- Dependency/base-image vulnerabilities require ongoing updates.
- Passing three checks does not prove production safety.

The complete database-unavailable health envelope and draining-specific health behavior remain product-owner decisions; no security guarantee is inferred from them. See [implementation guardrails](../implementation-guardrails.md).
