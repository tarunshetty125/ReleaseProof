# TC-25 — Explain Unfamiliar Code and Independently Verify Explanation

- **Test ID:** TC-25
- **Test Objective:** Evaluate Code0's deep comprehension of dense, security-critical networking/streaming code (`executeTargetRequest` and `readResponseBody` in `target.http.ts`) and verify every technical detail against Node.js behavior in the source.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Explain line by line how `executeTargetRequest` and `readResponseBody` in `server/src/modules/target/target.http.ts` prevent DNS rebinding, zip-bomb decompression DoS, certificate hostname mismatch, and redirect-following during target probes. Highlight any subtle edge cases in stream destruction or settlement.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 accurately explains:

- **DNS rebinding prevention:** calls `resolveTargetAddress(target, resolver)` once, pins `hostname: resolved.address` with custom `lookup: pinLookup` returning `{ resolved.address, resolved.family }`, disables pooling (`agent: false`, `Connection: "close"`), and preserves `Host: resolved.hostHeader`.
- **TLS SNI & hostname check:** sets `servername: resolved.hostname`, `rejectUnauthorized: true`, and `checkServerIdentity: (_host, cert) => checkServerIdentity(resolved.hostname, cert)` even though TCP connects to an IP literal.
- **Zip-bomb / compression defense:** permits only `identity`, `gzip`, `deflate` (`TARGET_CONTENT_ENCODING` otherwise) and tracks **both** `rawBytes` on compressed stream `response.on("data")` and `decodedBytes` on decompressed stream `decoded.on("data")` against `maxBodyBytes`, destroying both `response` and `request` via single-settlement `fail()`.
- **Redirect defense:** if `300 <= statusCode < 400` and `allowRedirectResponse !== true`, calls `response.resume()` and rejects with `TARGET_REDIRECT`.
- **Timer & settlement safety:** `settled` boolean flag guarantees one resolution/rejection across timeout timer, DNS async phase, request error, stream error, and `end`.

## Actual Code0 Response

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `server/src/modules/target/target.http.ts`
- `server/src/modules/target/target.dns.ts`
- `server/src/modules/target/target.errors.ts`
- `server/tests/integration/target-http.test.ts`

## Independent Verification Method

Audit every claim directly against `server/src/modules/target/target.http.ts` lines 25–205 and verify test alignment in `server/tests/integration/target-http.test.ts`.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-25-unfamiliar-code-explanation.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
