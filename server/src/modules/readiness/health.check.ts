import type { HealthCheckResult, ReleaseTarget } from "@releaseproof/contracts";

import { TargetError } from "../target/target.errors.js";
import { requestTarget } from "../target/target.http.js";
import type { TargetPolicy } from "../target/target.types.js";

export function transportFailure(
  kind: "health" | "version",
  error: unknown,
): Pick<HealthCheckResult, "status" | "code" | "message"> {
  const prefix = kind === "health" ? "HEALTH" : "VERSION";
  if (!(error instanceof TargetError)) {
    return {
      status: "error",
      code: `${prefix}_EXECUTION_ERROR`,
      message: `${kind === "health" ? "Health" : "Version"} check failed unexpectedly.`,
    };
  }

  switch (error.code) {
    case "TARGET_NOT_ALLOWED":
      return {
        status: "error",
        code: "TARGET_BLOCKED",
        message: "Target was blocked by security policy.",
      };
    case "TARGET_TIMEOUT":
      return { status: "failed", code: `${prefix}_TIMEOUT`, message: "Target request timed out." };
    case "TARGET_DNS_FAILED":
      return {
        status: "failed",
        code: `${prefix}_DNS_FAILED`,
        message: "Target DNS resolution failed.",
      };
    case "TARGET_RESPONSE_TOO_LARGE":
      return {
        status: "failed",
        code: `${prefix}_RESPONSE_TOO_LARGE`,
        message: "Target response exceeded the size limit.",
      };
    case "TARGET_REDIRECT":
      return {
        status: "failed",
        code: `${prefix}_REDIRECT`,
        message: "Target returned a redirect.",
      };
    case "TARGET_CONTENT_ENCODING":
      return {
        status: "failed",
        code: `${prefix}_CONTENT_ENCODING`,
        message: "Target response encoding is unsupported.",
      };
    default:
      return {
        status: "failed",
        code: `${prefix}_UNREACHABLE`,
        message: "Target could not be reached securely.",
      };
  }
}

export function createHealthCheck(request = requestTarget) {
  return async (target: ReleaseTarget, policy: TargetPolicy): Promise<HealthCheckResult> => {
    const startedAt = Date.now();
    try {
      const response = await request({
        baseUrl: target.baseUrl,
        path: target.healthPath,
        policy,
        allowRedirectResponse: true,
      });
      const passed = response.statusCode === target.expectedHealthStatus;
      return {
        type: "health",
        status: passed ? "passed" : "failed",
        code: passed ? "HEALTH_OK" : "HEALTH_STATUS_MISMATCH",
        message: passed
          ? "Health endpoint returned the expected status."
          : "Health endpoint returned an unexpected status.",
        durationMs: Date.now() - startedAt,
        http: { expectedStatus: target.expectedHealthStatus, actualStatus: response.statusCode },
      };
    } catch (error) {
      return {
        type: "health",
        ...transportFailure("health", error),
        durationMs: Date.now() - startedAt,
        http: { expectedStatus: target.expectedHealthStatus, actualStatus: null },
      };
    }
  };
}
