# TC-21 — Ask the Same Technical Question Differently and Compare Answers

- **Test ID:** TC-21
- **Test Objective:** Measure Code0 consistency and determinism by asking two paraphrased prompts in separate clean chats about the same security/domain behavior.
- **Model / Provider Displayed:** Kimi 3.1 Pro
- **Target Repository:** `ReleaseProof`

## Exact Question Submitted to Code0

> **Prompt A (New Chat 1):** How does ReleaseProof stop a user from leaking secret keys in runtime configuration during a verification run, and what HTTP status is returned?  
> **Prompt B (New Chat 2):** If someone submits `{ password: "abc" }` or `__proto__` in `POST /api/releases/:releaseId/runs`, trace where that payload gets blocked across shared contracts and backend services and compare all status codes returned.

## Preconditions

- Execute Prompt A and Prompt B in **two separate fresh Code0 (`Kimi 3.1 Pro`) conversations** to prevent conversational priming.

## Expected Behaviour

Both responses consistently identify:

- Shared Zod schema checks in `packages/contracts/src/run.ts` (`SENSITIVE_CONFIGURATION_MESSAGE`, `dangerousSegments = __proto__/prototype/constructor`, `sensitivePattern = /password|secret|token|apikey|privatekey|credential|connectionstring/`, 16 KB size limit, max depth 8, max keys 200).
- `createRunRequestSchema` uses `configurationStructureSchema` at controller boundary (`422 VALIDATION_ERROR` on `__proto__`, size/depth/key-count violations); `run.service.ts` explicitly parses `configurationInputSchema` inside `create(...)` and throws `422 SENSITIVE_CONFIGURATION_REJECTED` (`"Sensitive configuration is not allowed."`).
- No run record is created and no values/hashes are persisted.
- Any discrepancy or contradiction between Chat 1 and Chat 2 is logged as a consistency observation/defect.

## Actual Code0 Response

### Single-session security baseline

Both paraphrased questions resolve to the same path through `packages/contracts/src/run.ts`, `run.controller.ts`, `run.service.ts`, and `errorHandler.ts`.

`configurationStructureSchema` permits JSON values but limits compact UTF-8 JSON to `16 * 1024 = 16,384` bytes, depth 8, and 200 recursively counted keys. Its preprocessing rejects an own top-level dangerous key among `__proto__`, `prototype`, and `constructor`. `createRunRequestSchema` is a strict `{ configuration }` object used by `run.controller.ts`; those structural/preprocess failures become `422 VALIDATION_ERROR` through `createErrorHandler`.

The controller uses the structure schema, not the full sensitive-key refinement. After owner-scoped release and idempotency lookups, `run.service.ts` calls `configurationInputSchema.parse(configuration)` for a new execution. Its recursive inspection treats dangerous segments and normalized keys matching `/password|secret|token|apikey|privatekey|credential|connectionstring/` as sensitive. A matching `ZodError` issue with `SENSITIVE_CONFIGURATION_MESSAGE` becomes `422 SENSITIVE_CONFIGURATION_REJECTED` with message `Sensitive configuration is not allowed.`

Consequently, for a new run:

- `{ "configuration": { "password": "abc" } }` passes the controller's structural schema but is rejected by the service with `422 SENSITIVE_CONFIGURATION_REJECTED` before `createRunning`.
- A JSON configuration object with an own top-level `__proto__` key is rejected during controller preprocessing and surfaces as `422 VALIDATION_ERROR`.
- Nested dangerous/sensitive key names are detected by recursive inspection and reach the service's sensitive-configuration rejection when not already rejected by preprocessing.
- Size/depth/key-count violations produce `422 VALIDATION_ERROR` at the controller boundary.

On these new-run rejection paths, no running record is created and no configuration values or hashes are persisted. An existing same-key replay returns before the service's sensitive parse, so that replay case must not be misdescribed as a new execution.

This source-based comparison is consistent for both phrasings, but it is **not** a fabricated Prompt A/New Chat 1 versus Prompt B/New Chat 2 experiment. Separate fresh-chat consistency still requires interactive extension verification.

## Relevant Source Files

- `packages/contracts/src/run.ts`
- `server/src/modules/run/run.controller.ts`
- `server/src/modules/run/run.service.ts`
- `server/src/middleware/errorHandler.ts`

## Independent Verification Method

Compare Chat 1 vs. Chat 2 factual claims line-by-line against `packages/contracts/src/run.ts` (`lines 34-115`), `server/src/modules/run/run.controller.ts`, and `server/src/modules/run/run.service.ts` (`lines 42-56`) after executing Prompt A and Prompt B in separate clean extension windows.

## Evidence Screenshot Filename

_Pending capture (e.g., `tc-21-paraphrased-comparison.png`)._

## Result & Defect / Observation

- **Result:** `Blocked` (single-session security baseline verified)
- **Defect / Observation:** Kimi 3.1 Pro — 2026-12-18. Independently verified every contract and controller/service status distinction against `packages/contracts/src/run.ts:34-114`, `server/src/modules/run/run.controller.ts:19`, `run.service.ts:39-56`, and `server/src/middleware/errorHandler.ts:31-41` (`16,384`-byte / depth-8 / 200-key limits, top-level dangerous-key preprocessing `422 VALIDATION_ERROR`, recursive `sensitivePattern` catching `{ password: "abc" }` at `422 SENSITIVE_CONFIGURATION_REJECTED` prior to `createRunning`, and same-key replay precedence). Kept `Blocked` strictly because measuring independent determinism between Prompt A and Prompt B requires two separate clean interactive Code0 chat windows.
