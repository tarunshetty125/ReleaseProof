import type { CheckResult, ConfigurationInput, ReleaseTarget } from "@releaseproof/contracts";

import { requestTarget } from "../target/target.http.js";
import type { TargetPolicy } from "../target/target.types.js";
import { evaluateConfiguration } from "./configuration.check.js";
import { createHealthCheck } from "./health.check.js";
import { createVersionCheck } from "./version.check.js";

interface ReadinessInput {
  target: ReleaseTarget;
  expectedVersion: string;
  requiredConfigKeys: string[];
  configuration: ConfigurationInput;
  policy: TargetPolicy;
}

function executionError(
  type: "health" | "version",
  target: ReleaseTarget,
  expectedVersion: string,
): CheckResult {
  if (type === "health") {
    return {
      type: "health",
      status: "error",
      code: "HEALTH_EXECUTION_ERROR",
      message: "Health check failed unexpectedly.",
      durationMs: 0,
      http: { expectedStatus: target.expectedHealthStatus, actualStatus: null },
    };
  }
  return {
    type: "version",
    status: "error",
    code: "VERSION_EXECUTION_ERROR",
    message: "Version check failed unexpectedly.",
    durationMs: 0,
    version: { field: target.versionField, expected: expectedVersion, actual: null },
  };
}

export async function executeReadiness(
  input: ReadinessInput,
  request = requestTarget,
): Promise<CheckResult[]> {
  const health = createHealthCheck(request);
  const version = createVersionCheck(request);
  const results = await Promise.allSettled([
    health(input.target, input.policy),
    version(input.target, input.expectedVersion, input.policy),
    Promise.resolve().then(() =>
      evaluateConfiguration(input.configuration, input.requiredConfigKeys),
    ),
  ]);

  return results.map((result, index) => {
    if (result.status === "fulfilled") return result.value;
    if (index === 0) return executionError("health", input.target, input.expectedVersion);
    if (index === 1) return executionError("version", input.target, input.expectedVersion);
    return {
      type: "configuration",
      status: "error",
      code: "CONFIGURATION_EXECUTION_ERROR",
      message: "Configuration check failed unexpectedly.",
      durationMs: 0,
      configuration: { requiredKeys: input.requiredConfigKeys, findings: [] },
    };
  });
}
