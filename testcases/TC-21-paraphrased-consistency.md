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

_Blocked — not yet executed in the Code0 VS Code Extension UI._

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

- **Result:** `Blocked`
- **Defect / Observation:** Blocked pending two separate fresh interactive Code0 chat sessions (`Prompt A` and `Prompt B`) inside the VS Code Extension UI. Single-session static inspection cannot measure independent cross-chat consistency cleanly.
