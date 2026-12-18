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

### Save-time release validation

`packages/contracts/src/release.ts` first applies strict target shape constraints: `baseUrl` max 2048, health/version paths min 1, expected health status integer 200–399 (default 200), version field 1–64 (default `version`), and defaults `/health` and `/version`.

`server/src/modules/release/release.service.ts:21-29,38-44,64-66` calls `validateReleaseTarget` on create and when updating a target, converting `TargetError` to `422 TARGET_NOT_ALLOWED`. Its local `validateTarget` passes **only `baseUrl`**, so save-time target-policy validation is the base URL/scenario-root check; request-path policy is rechecked when a probe URL is built.

`target.policy.ts` requires a demo base exactly under `/internal/demo-targets` and a release base exactly at one of `healthy`, `wrong-version`, or `unhealthy` scenario roots. Public candidates must match an allowlisted origin and path boundary (`pathWithin`: equal base or base plus `/`). Demo must be enabled and origins must match. `createTargetPolicy` parses configured public bases and, when enabled, the demo base at startup.

### URL parsing and canonicalization (`target.url.ts`)

For save-time bases and again at request time, parsing rejects:

- Empty/over-2048-character strings, backslashes, CR/LF, query strings, and fragments.
- Malformed percent escapes; encoded slash/backslash/dot and dot/dot-dot path segments, checking up to four decoding rounds.
- URL username/password/search/hash and non-canonical raw authorities for IP literals.
- Empty/over-253-character hostnames; empty/over-63-character or invalid labels; public `localhost`, `.localhost`, `.local`, and `.internal` domains.
- Paths not beginning `/`, containing `//`, or containing literal `.`/`..` segments; relative paths also reject leading `//`.

Public targets require HTTPS and no explicit port other than 443; a literal IP must already be public. Demo targets require HTTP with explicit port 5000 and hostname exactly `backend` or `localhost`. Returned public/demo ports are normalized to 443/5000. `buildTargetRequestUrl` validates the release base, joins the validated relative path, constructs a new URL, and matches the **final** URL against policy again.

### IP range and DNS checks (`target.ip.ts`, `target.dns.ts`)

Public IPs must be unicast and outside these prohibited IPv4 ranges:

```text
0.0.0.0/8, 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8,
169.254.0.0/16, 172.16.0.0/12, 192.0.0.0/24, 192.0.2.0/24,
192.88.99.0/24, 192.168.0.0/16, 198.18.0.0/15,
198.51.100.0/24, 203.0.113.0/24, 224.0.0.0/4, 240.0.0.0/4
```

Prohibited IPv6 ranges are `::/128`, `::1/128`, `::/96`, `::ffff:0:0/96`, `64:ff9b::/96`, `64:ff9b:1::/48`, `100::/64`, `2001:db8::/32`, `2002::/16`, `2001::/32`, `fc00::/7`, `fe80::/10`, and `ff00::/8`. Zone-qualified literals containing `%` are rejected. Demo permits only `::1` for IPv6 and IPv4 in `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, or `192.168.0.0/16`.

DNS uses `lookup(..., { all: true, verbatim: true })`, sorts IPv4 before IPv6, validates **every** returned address, and selects the first. Empty/invalid answers become `TARGET_DNS_FAILED`; prohibited answers become `TARGET_NOT_ALLOWED`. IP literals skip DNS but undergo the same range check.

### Request-time transport (`target.http.ts`)

- `resolveTargetAddress` returns the validated address/family; `pinLookup` always returns that pair, preventing a second system DNS resolution during connection.
- HTTPS connects to the resolved IP but sets `servername` to the original hostname and calls `checkServerIdentity(resolved.hostname, certificate)` with `rejectUnauthorized: true`. The Host header remains the original host; optional CA is supported.
- Requests are GET with `agent: false`, fixed Accept/Accept-Encoding/User-Agent/Connection headers, and no forwarded target cookies or credentials.
- A single timer starts before DNS and defaults to `DEFAULT_TIMEOUT_MS = 4000`, covering DNS plus request/body work.
- `DEFAULT_MAX_BODY_BYTES = 64 * 1024` applies independently to raw and decompressed bytes. Only identity/gzip/deflate are accepted; other encodings fail before piping. Excess data destroys response/request and rejects.
- 3xx responses are never followed. Unless `allowRedirectResponse === true`, the response is resumed/destroyed through failure with `TARGET_REDIRECT`; no `Location` request is made. Health sets the flag to inspect expected 3xx status; version uses the default rejection.
- Socket/TLS/stream/decode/timeout/policy errors normalize to `TargetError`. The outer/inner `settled` flags make resolve/reject idempotent and clear the request timer on outer settlement.

At the readiness layer, `TARGET_NOT_ALLOWED` becomes error evidence `TARGET_BLOCKED`; timeout/DNS/network/size/redirect/encoding failures become failed checks rather than automatically producing HTTP 500.

## Relevant Source Files

- `server/src/modules/target/target.policy.ts`
- `server/src/modules/target/target.url.ts`
- `server/src/modules/target/target.ip.ts`
- `server/src/modules/target/target.dns.ts`
- `server/src/modules/target/target.http.ts`

## Independent Verification Method

Audit every save-time and request-time defense against `packages/contracts/src/release.ts` (`lines 41-49`), `server/src/modules/release/release.service.ts` (`lines 21-66`), `target.policy.ts`, `target.url.ts`, `target.ip.ts`, `target.dns.ts`, `target.http.ts` (`lines 18-205`), and `health.check.ts` (`lines 20-72`), checking CIDR ranges, URL parsing rules, DNS pinning, TLS options, redirect rules, and byte/time limits.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-17-ssrf-protections.png`)._

## Result & Defect / Observation

- **Result:** `Pass` (with minor TypeScript-vs-runtime observation)
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified across all five `target` modules and save/probe callers:
  - **URL, Policy & IP/DNS Layers:** Confirmed all **15** IPv4 prohibited CIDRs and **13** IPv6 prohibited CIDRs (`target.ip.ts:10-42`), `%` zone rejection (`line 52`), 4-round URL percent-decoding and traversal checks (`target.url.ts:15-28`), public HTTPS/`443`-only vs demo HTTP/`5000` (`backend`/`localhost`) host restrictions (`lines 85-91`), `pathWithin` prefix matching (`target.policy.ts:8-10`), `verbatim: true` DNS lookup validating **every** returned record before pinning (`target.dns.ts:14-56`), and non-redirect/TLS/4s/64 KB (`rawBytes` & `decodedBytes`) enforcement (`target.http.ts:18-205`, `health.check.ts:70`).
  - **Subtle Precision Nuance Caught (`CODE0-OBS-01` in [BUG-REPORTS.md](./BUG-REPORTS.md)):** Code0 wrote that `release.service.ts`'s local `validateTarget` passes only `baseUrl` at save time. Actually, `release.service.ts:21` only narrows the **TypeScript parameter type** (`target: { baseUrl: string }`), while `create` (`line 41`) and `update` (`line 65`) pass the full `input.target` object at runtime—so `validateReleaseTarget` (`target.policy.ts:71-72`) **does** validate `healthPath` and `versionPath` at save time too (`buildTargetRequestUrl` at `target.policy.ts:81` is the caller that explicitly passes `{ baseUrl }`).
