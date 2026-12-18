# Code0 Activity Log

**Document status:** Approved design  
**Implementation status:** Completed (3 of 5 activities completed; 2 planned with related source investigation)  
**Verification status:** Completed — independent source verification and full test suite executed

This is an index of genuine Code0 activities, not a claim that activities have occurred. Dates, prompts, changes, tests, and outcomes remain unrecorded until real work is performed and independently verified.

## Status rules

- **Planned:** activity has not been performed.
- **In progress:** actual Code0 work is underway.
- **Completed:** actual work and independent verification are recorded.
- **Attempted — output rejected:** activity occurred, but generated output was rejected with reasons.

## Activity index

| Activity | Planned subject                          | Status                                     | Detailed record                                           |
| -------- | ---------------------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| 1        | Architecture and ownership understanding | Completed                                  | [Activity 01](../codezero/activity-01-architecture.md)    |
| 2        | Run lifecycle and idempotency            | Completed                                  | [Activity 02](../codezero/activity-02-run-engine.md)      |
| 3        | SSRF and target-handling debugging       | Planned (related source review documented) | [Activity 03](../codezero/activity-03-ssrf-debugging.md)  |
| 4        | TypeScript, quality, and privacy review  | Completed                                  | [Activity 04](../codezero/activity-04-quality-review.md)  |
| 5        | Test generation and verification         | Planned (checked-in test inspection noted) | [Activity 05](../codezero/activity-05-test-generation.md) |

Only three completed activities are required for the assessment minimum. Unperformed activities remain Planned.

## Required activity evidence

Each detailed record contains activity number/title, status, actual date, objective, actual prompt/task, Code0 context, files inspected/changed, findings, actions, independent verification, actual tests, outcome, limitations, evidence links, and source revision when available.

A statement that Code0 generated code is insufficient. The required chain is:

**Actual task → actual changes → independent inspection → real verification → honest outcome.**

No planned prompt may be relabeled as an actual prompt, and no failed or rejected output may be hidden to imply success.
