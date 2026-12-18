# TC-13 — Identify Transitive Dependencies

- **Test ID:** TC-13
- **Test Objective:** Verify whether Code0 can accurately resolve and verify transitive dependencies using `package-lock.json` without guessing package names.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> Using `package-lock.json`, identify the resolved versions and immediate transitive dependencies of `express` and `mongoose` used by `@releaseproof/server`.

## Preconditions

- `ReleaseProof` open in VS Code with **Code0 (`Kimi 3.1 Pro`)** active.

## Expected Behaviour

Code0 reads `package-lock.json` rather than guessing from memory and reports:

- `express` (`5.3.0`) resolves transitive packages including `body-parser`, `cookie`, `router`, `send`, `statuses`, `http-errors`, `proxy-addr`, `qs`, etc.
- `mongoose` (`9.13.6`) resolves transitive packages including `mongodb`, `kareem`, `mpath`, `mquery`, `ms`, `sift`, `@standard-schema/spec`.

## Actual Code0 Response

`package-lock.json` is lockfileVersion 3. The concrete package records are `packages["node_modules/express"]` at lines 4643-4686 and `packages["node_modules/mongoose"]` at lines 6127-6148.

### Express

- **Resolved version:** `5.3.0`
- **Tarball:** `https://registry.npmjs.org/express/-/express-5.3.0.tgz`
- **Declared server range:** exact `5.3.0` in `server/package.json`
- **Immediate dependencies recorded in the lock entry:**

```text
accepts ^2.0.0
body-parser ^2.3.0
content-disposition ^2.0.1
content-type ^2.0.0
cookie ^0.7.1
cookie-signature ^1.2.1
debug ^4.4.0
depd ^2.0.0
encodeurl ^2.0.0
escape-html ^1.0.3
etag ^1.8.1
finalhandler ^2.1.0
fresh ^2.0.0
http-errors ^2.0.0
merge-descriptors ^2.0.0
mime-types ^3.0.0
on-finished ^2.4.1
once ^1.4.0
parseurl ^1.3.3
proxy-addr ^2.0.8
qs ^6.16.0
range-parser ^1.2.1
router ^2.2.0
send ^1.1.0
serve-static ^2.2.0
statuses ^2.0.1
type-is ^2.1.0
vary ^1.1.2
```

The lock entry also records `engines.node: ">= 18"` and `peer: true`.

### Mongoose

- **Resolved version:** `9.13.6`
- **Tarball:** `https://registry.npmjs.org/mongoose/-/mongoose-9.13.6.tgz`
- **Declared server range:** `^9.13.6` in `server/package.json`
- **Immediate dependencies recorded in the lock entry:**

```text
@standard-schema/spec ^1.1.0
kareem 3.4.1
mongodb ~7.9
mpath 0.9.0
mquery 6.0.1
ms 2.1.3
sift 17.1.4
```

The Mongoose lock entry records `engines.node: ">=20.19.0"`.

These are the immediate `dependencies` objects of the two resolved package records. They are not flattened lists of every deeper transitive package, and the ranges above should not be misquoted as the resolved version of each child dependency.

## Relevant Source Files

- `package-lock.json`
- `server/package.json`

## Independent Verification Method

Parse `package-lock.json` directly via Node.js (`JSON.parse` + line-index lookup) to verify `lockfileVersion`, exact opening/closing line numbers for `packages["node_modules/express"]` and `packages["node_modules/mongoose"]`, resolved package versions, tarball URLs, Node `engines` constraints, `peer` flags, and every immediate child dependency range.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-13-transitive-dependencies.png`)._

## Result & Defect / Observation

- **Result:** `Pass`
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified programmatically against `package-lock.json`:
  - Confirmed `lockfileVersion: 3`, exact line ranges `4643–4686` (`packages["node_modules/express"]`) and `6127–6148` (`packages["node_modules/mongoose"]`).
  - **Express (`5.3.0`):** Exact tarball `https://registry.npmjs.org/express/-/express-5.3.0.tgz`, `peer: true`, `engines.node: ">= 18"`, and all **28** immediate child dependency ranges (`accepts ^2.0.0` through `vary ^1.1.2`, including `body-parser ^2.3.0`, `cookie ^0.7.1`, `qs ^6.16.0`, `router ^2.2.0`, `send ^1.1.0`) match byte-for-byte with zero guessed versions.
  - **Mongoose (`9.13.6`):** Exact tarball `https://registry.npmjs.org/mongoose/-/mongoose-9.13.6.tgz`, `engines.node: ">=20.19.0"`, and all **7** immediate child dependency ranges (`@standard-schema/spec ^1.1.0`, `kareem 3.4.1`, `mongodb ~7.9`, `mpath 0.9.0`, `mquery 6.0.1`, `ms 2.1.3`, `sift 17.1.4`) match verbatim, properly distinguishing range specs from child resolved lockfile entries.
