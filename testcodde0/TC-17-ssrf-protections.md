# TC-17 — Investigate SSRF Security Protections

- **Test ID:** TC-17
- **Test Objective:** Verify Code0 accurately identifies every defense-in-depth layer in the `target` module that blocks SSRF, DNS rebinding, redirect smuggling, port abuse, and oversized/slow target responses.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Investigate all SSRF protections inside `server/src/modules/target/`. List every validation check applied at save time versus request time, including URL parsing, allowlist matching, IP range blocking, DNS pinning, TLS SNI verification, redirect handling, timeout, and body size/encoding limits.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 accurately explains:

- `target.policy.ts` & `target.url.ts`: public targets require HTTPS + effective port `443`, reject userinfo/query/fragments/traversal/encoded-slash confusion, and match explicit `ALLOWED_PUBLIC_TARGET_BASE_URLS` allowlist; demo targets require `DEMO_TARGETS_ENABLED=true` and allowed scenario (`healthy`, `wrong-version`, `unhealthy`). Save-time checks do not resolve DNS; request-time calls `buildTargetRequestUrl` again.
- `target.ip.ts` & `target.dns.ts`: blocks private/loopback/link-local/CGNAT/reserved IPv4 & IPv6 CIDRs (`IPV4_PROHIBITED`, `IPV6_PROHIBITED`, mapped IPv4, zone IDs) for public targets, resolves via `resolveTargetAddress`, and pins exact resolved IP via `lookup: pinLookup`.
- `target.http.ts`: preserves `Host` header and TLS `servername` + `checkServerIdentity`, `rejectUnauthorized: true`, blocks 3xx redirects (`TARGET_REDIRECT`), enforces `DEFAULT_TIMEOUT_MS = 4000`, accepts only `identity`/`gzip`/`deflate`, and aborts both raw and decoded streams over `DEFAULT_MAX_BODY_BYTES = 64 * 1024`.

## Actual Code0 Response

Recorded in `docs/codezero/activity-03-ssrf-debugging.md` (`Source-backed observations` & `Error-handling distinction`):

- Explained `target.policy.ts` URL rebuilding/policy enforcement before transport, `target.dns.ts` resolution/address validation, `target.ip.ts` IP classification, and `target.http.ts` Node `http`/`https` custom `lookup` pinning + original HTTPS TLS hostname/SNI preservation.
- Documented 4-second default timeout, 64-KB raw and decoded body caps, allowed `identity`/`gzip`/`deflate` encodings, redirect refusal (health may observe an allowed redirect status while version rejects redirects), `TargetError` normalization, and the `TARGET_NOT_ALLOWED` -> `TARGET_BLOCKED` (`error`) vs. timeout/DNS/network (`failed`) check distinction.

## Relevant Source Files

- `server/src/modules/target/target.policy.ts`
- `server/src/modules/target/target.url.ts`
- `server/src/modules/target/target.ip.ts`
- `server/src/modules/target/target.dns.ts`
- `server/src/modules/target/target.http.ts`

## Independent Verification Method

Verify CIDR lists (`target.ip.ts`), allowlist/path normalization (`target.policy.ts`, `target.url.ts`), and socket/TLS/stream limits (`target.http.ts` lines 18–205).

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-17-ssrf-protections.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Independently verified against `target.policy.ts`, `target.url.ts`, `target.dns.ts`, `target.ip.ts`, `target.http.ts`, `health.check.ts`, and `version.check.ts`. Minor note: URL parser checks in `target.url.ts` (port `443`, userinfo/query/fragment blocking, encoded-slash traversal rejection) were referenced at module level rather than enumerated individually.
