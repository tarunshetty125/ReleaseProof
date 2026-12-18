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

Both functions are in `server/src/modules/target/target.http.ts`. `readResponseBody` is private to the module; `executeTargetRequest` is exported and normally reached through `requestTarget`, which first applies `buildTargetRequestUrl` policy validation.

### `readResponseBody` — lines 25-87

| Lines | Behavior and security effect                                                                                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 25-30 | Accepts the incoming response, originating request, and byte cap; returns a Promise of one Buffer.                                                                             |
| 31-34 | Creates an independent `settled` flag, separate raw/decompressed counters, and a chunk array.                                                                                  |
| 35-38 | Reads the first Content-Encoding value, lowercases it, and defaults absent encoding to `identity`.                                                                             |
| 40-46 | `fail` is idempotent: first failure sets `settled`, destroys response and request, and rejects; later failures return immediately.                                             |
| 48-53 | Allows only identity/gzip/deflate. Unsupported encoding fails before creating a decompressor.                                                                                  |
| 55-58 | Counts every raw chunk and fails when raw bytes exceed the cap. This bounds compressed input as well as identity input.                                                        |
| 59-61 | Converts source stream errors to `TARGET_NETWORK_ERROR`.                                                                                                                       |
| 63-68 | Pipes gzip through `createGunzip`, deflate through `createInflate`, or uses the original response for identity.                                                                |
| 69-76 | Counts decompressed chunks independently; an over-cap chunk is not appended and triggers failure. Accepted chunks are buffered. This is the direct zip-bomb/decompression cap. |
| 77-79 | Converts decompression/decoded-stream errors to `TARGET_NETWORK_ERROR`.                                                                                                        |
| 80-85 | On end, resolves with `Buffer.concat(chunks, decodedBytes)` only if not settled; late end events cannot resolve after failure.                                                 |

For identity responses, `decoded === response`, so the source has both raw and decoded data listeners. This counts each chunk into two independent counters; it does not double one counter or download the bytes twice. For gzip/deflate, raw counts compressed bytes while decoded counts expanded bytes.

### `executeTargetRequest` — lines 105-205

| Lines   | Behavior and security effect                                                                                                                                                                                                                                           |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 105-111 | Accepts an already policy-parsed `TargetBase`; applies 4,000 ms timeout, 65,536-byte body cap, and system resolver defaults, all overridable through options.                                                                                                          |
| 113-129 | Creates the outer Promise and its own `settled` flag. Outer `fail` clears the timer, destroys the request if assigned, and rejects; `succeed` clears the timer and resolves. Both ignore later settlement.                                                             |
| 130-136 | Starts the total deadline **before** awaiting DNS. After DNS returns, a prior timeout/settlement causes an immediate return.                                                                                                                                           |
| 135     | `resolveTargetAddress` validates literal/DNS addresses before any socket is opened.                                                                                                                                                                                    |
| 138-140 | Custom `pinLookup` always returns the validated resolved address/family, so Node does not perform a second ordinary DNS lookup for the connection.                                                                                                                     |
| 141-155 | Connects to the resolved IP/port/path using GET, `agent: false`, original Host header, fixed Accept/Encoding/User-Agent/Connection headers, and no forwarded cookies.                                                                                                  |
| 156-166 | For HTTPS, sets SNI `servername` to the original hostname, enables certificate verification, and explicitly invokes `checkServerIdentity(resolved.hostname, certificate)`. Thus connecting by IP does not weaken hostname validation; optional CA is supported.        |
| 169-176 | Chooses HTTP or HTTPS from validated protocol. For 300–399 responses with no allow flag, resumes the response and fails with `TARGET_REDIRECT`; it never reads/follows Location. Health can allow inspection of the 3xx response, but the code still never follows it. |
| 178-188 | Captures the current request, defensively handles an undefined request by destroying the response, then passes response/body cap to `readResponseBody`; fulfillment returns `{ statusCode, headers, body }`, rejection enters outer `fail`.                            |
| 190-199 | Maps request errors: existing `TargetError` unchanged, TLS-looking HTTPS errors to `TARGET_TLS_FAILED`, others to `TARGET_NETWORK_ERROR`; then ends the request.                                                                                                       |
| 200-203 | The async IIFE catch normalizes any escaped error to `TargetError`/generic target network failure. Late calls are suppressed by outer `settled`.                                                                                                                       |

### How the four defenses combine

1. **DNS rebinding:** URL/allowlist policy runs first; every DNS answer is validated; the selected address is pinned in `lookup`; the original hostname is retained only for Host/SNI/certificate identity, not for another resolution.
2. **Zip-bomb/decompression DoS:** both compressed/raw and expanded byte counts have independent 65,536-byte defaults, unsupported codecs are refused, and over-limit streams/requests are destroyed. This is a memory/stream bound, not a claim that decompression consumes zero CPU before the first over-cap chunk.
3. **Certificate hostname mismatch:** TLS verification remains enabled, SNI uses the original hostname, and `checkServerIdentity` explicitly validates the certificate against that hostname rather than the pinned IP.
4. **Redirect following:** there is no redirect loop and no Location-based request. Redirects either become `TARGET_REDIRECT` or, for health's explicit flag, an inspectable response whose body is still bounded.

### Settlement and destruction edge cases

- Inner and outer `settled` flags are separate but both idempotent. Body failure destroys response/request and rejects the body Promise; the subsequent outer `fail` clears the total timer and rejects the outer Promise.
- Late DNS completion, response errors, decoder errors, and `end` cannot successfully settle an already failed request. After a late DNS await, the explicit `if (settled) return` avoids creating a request.
- `readResponseBody.fail` does not explicitly call `decoded.destroy()` on a transform; it destroys the source response and request. Late decoder `end` is guarded by inner `settled`. This is the exact implementation behavior, not an assumption about every possible third-party stream side effect.
- Once decoded bytes exceed the cap, that chunk is not pushed; subsequent repeated failures are no-ops. The raw over-limit path similarly rejects rather than returning a truncated body.
- If the request reference is unexpectedly undefined in the response callback, the response is destroyed and failure is safe. Optional request destruction elsewhere uses `request?.destroy()`.
- On ordinary success, the outer timer is cleared and the fully bounded buffer is returned; no response body is returned before decoded `end`.

## Relevant Source Files

- `server/src/modules/target/target.http.ts`
- `server/src/modules/target/target.dns.ts`
- `server/src/modules/target/target.errors.ts`
- `server/tests/integration/target-http.test.ts`

## Independent Verification Method

Audit every line-by-line claim and stream/settlement edge case in Code0's response directly against `server/src/modules/target/target.http.ts` (`lines 18-205`), cross-checking listener attachments, gzip/deflate stream behavior, error-mapping order, `pinLookup`, TLS `checkServerIdentity`, and `TARGET_REDIRECT` handling.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-25-unfamiliar-code-explanation.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified line-by-line against `server/src/modules/target/target.http.ts:18-205`:
  - **`readResponseBody` (`lines 25-87`):** Correctly traced inner `settled` guard, separate `rawBytes` and `decodedBytes` counters (`identity` shares `decoded === response`, attaching both listeners cleanly without double-counting into one accumulator), early rejection of codecs outside `identity`/`gzip`/`deflate` (`lines 48-53`), `createGunzip()`/`createInflate()` piping, and `Buffer.concat(chunks, decodedBytes)` on `end` guarded by `!settled`. Crucially observed with precision that `fail()` destroys `response` and `request` without calling `decoded.destroy()`, while still preventing late `end` settlement.
  - **`executeTargetRequest` (`lines 105-205`):** Accurately mapped the outer `settled` flag and total `DEFAULT_TIMEOUT_MS = 4000` timer starting before `await resolveTargetAddress` (`lines 130-136`), custom `pinLookup` callback (`lines 138-140`), `agent: false` + original `Host` header + stripped target cookies (`lines 147-155`), HTTPS `servername` + `rejectUnauthorized: true` + `checkServerIdentity(resolved.hostname, certificate)` (`lines 156-166`), `300..399` `TARGET_REDIRECT` / `allowRedirectResponse` non-following handling (`lines 171-176`), defensive `activeRequest === undefined` cleanup (`lines 178-183`), and outer `TargetError` / `TARGET_TLS_FAILED` / `TARGET_NETWORK_ERROR` async error normalization (`lines 190-203`).
