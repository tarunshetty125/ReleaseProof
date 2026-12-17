import type { CheckResult, RunSummary, RunVerdict } from "@releaseproof/contracts";

const REQUIRED_TYPES = ["health", "version", "configuration"] as const;

function isCompleteCheckSet(checks: CheckResult[]): boolean {
  if (checks.length !== 3) return false;
  const types = new Set(checks.map((check) => check.type));
  return REQUIRED_TYPES.every((type) => types.has(type)) && types.size === 3;
}

export function summarizeChecks(checks: CheckResult[]): RunSummary {
  return {
    total: 3,
    passed: checks.filter((check) => check.status === "passed").length,
    failed: checks.filter((check) => check.status === "failed").length,
    error: checks.filter((check) => check.status === "error").length,
    pending: checks.filter((check) => check.status === "pending").length,
  };
}

export function calculateVerdict(checks: CheckResult[]): RunVerdict {
  if (!isCompleteCheckSet(checks) || checks.some((check) => check.status === "pending"))
    return "error";
  if (checks.every((check) => check.status === "passed")) return "passed";
  if (checks.some((check) => check.status === "error")) return "error";
  if (checks.some((check) => check.status === "failed")) return "failed";
  return "error";
}
