import type {
  ConfigurationCheckResult,
  ConfigurationFindingReason,
  ConfigurationInput,
} from "@releaseproof/contracts";

const PLACEHOLDERS = new Set(["CHANGE_ME", "CHANGEME", "TODO", "REPLACE_ME", "YOUR_VALUE_HERE"]);

function readPath(configuration: ConfigurationInput, path: string): unknown {
  let current: unknown = configuration;
  for (const segment of path.split(".")) {
    if (typeof current !== "object" || current === null || Array.isArray(current)) return undefined;
    if (!Object.prototype.hasOwnProperty.call(current, segment)) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function findingReason(value: unknown): ConfigurationFindingReason | null {
  if (value === undefined) return "missing";
  if (value === null) return "empty";
  if (typeof value === "object") return "invalid_type";
  if (typeof value === "string") {
    const normalized = value.trim();
    if (normalized.length === 0) return "empty";
    if (PLACEHOLDERS.has(normalized.toUpperCase())) return "placeholder";
  }
  return null;
}

export function evaluateConfiguration(
  configuration: ConfigurationInput,
  requiredKeys: string[],
): ConfigurationCheckResult {
  const startedAt = Date.now();
  const findings = requiredKeys.flatMap((key) => {
    const reason = findingReason(readPath(configuration, key));
    return reason === null ? [] : [{ key, reason }];
  });
  const passed = findings.length === 0;

  return {
    type: "configuration",
    status: passed ? "passed" : "failed",
    code: passed ? "CONFIGURATION_OK" : "CONFIGURATION_INVALID",
    message: passed
      ? "All required configuration keys are valid."
      : "Required configuration keys are missing or invalid.",
    durationMs: Date.now() - startedAt,
    configuration: { requiredKeys, findings },
  };
}
