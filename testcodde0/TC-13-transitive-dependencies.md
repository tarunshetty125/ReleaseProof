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

_Blocked — not yet executed in the Code0 VS Code Extension UI._

## Relevant Source Files

- `package-lock.json`
- `server/package.json`

## Independent Verification Method

Run `node -e` against `package-lock.json` (`packages["node_modules/express"]` and `packages["node_modules/mongoose"]`) and verify every version and transitive package name Code0 mentions.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-13-transitive-dependencies.png`)._

## Result & Defect / Observation

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending interactive execution in Code0 VS Code Extension UI.
