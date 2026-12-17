import type { CheckResult, CheckStatus, CheckType } from "@releaseproof/contracts";
import { describe, expect, it } from "vitest";

import {
  calculateVerdict,
  summarizeChecks,
} from "../../src/modules/readiness/readiness.verdict.js";

function check(type: CheckType, status: CheckStatus): CheckResult {
  const base = { status, code: "TEST", message: "Test", durationMs: 0 };
  if (type === "health") return { ...base, type, http: { expectedStatus: 200, actualStatus: 200 } };
  if (type === "version")
    return { ...base, type, version: { field: "version", expected: "1.4.0", actual: "1.4.0" } };
  return { ...base, type, configuration: { requiredKeys: ["APP_MODE"], findings: [] } };
}

function set(health: CheckStatus, version: CheckStatus, configuration: CheckStatus): CheckResult[] {
  return [
    check("health", health),
    check("version", version),
    check("configuration", configuration),
  ];
}

describe("deterministic readiness verdict", () => {
  it("passes only when all checks pass", () => {
    expect(calculateVerdict(set("passed", "passed", "passed"))).toBe("passed");
    expect(summarizeChecks(set("passed", "passed", "passed"))).toEqual({
      total: 3,
      passed: 3,
      failed: 0,
      error: 0,
      pending: 0,
    });
  });

  it("fails when any check fails without errors", () => {
    expect(calculateVerdict(set("failed", "passed", "passed"))).toBe("failed");
    expect(calculateVerdict(set("passed", "failed", "passed"))).toBe("failed");
    expect(calculateVerdict(set("passed", "passed", "failed"))).toBe("failed");
  });

  it("errors when any check errors, including failure plus error", () => {
    expect(calculateVerdict(set("error", "passed", "passed"))).toBe("error");
    expect(calculateVerdict(set("failed", "error", "passed"))).toBe("error");
  });

  it("fails closed for pending, incomplete, duplicate, or invalid check sets", () => {
    expect(calculateVerdict(set("pending", "passed", "passed"))).toBe("error");
    expect(calculateVerdict(set("passed", "passed", "passed").slice(0, 2))).toBe("error");
    expect(
      calculateVerdict([
        check("health", "passed"),
        check("health", "passed"),
        check("configuration", "passed"),
      ]),
    ).toBe("error");
    expect(calculateVerdict([])).toBe("error");
  });

  it("summarizes actual result counts", () => {
    expect(summarizeChecks(set("failed", "error", "pending"))).toEqual({
      total: 3,
      passed: 0,
      failed: 1,
      error: 1,
      pending: 1,
    });
  });
});
