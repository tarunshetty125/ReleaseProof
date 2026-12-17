import type { ReleaseTarget, VersionCheckResult } from "@releaseproof/contracts";

import { requestTarget } from "../target/target.http.js";
import type { TargetPolicy } from "../target/target.types.js";
import { transportFailure } from "./health.check.js";

function jsonField(document: unknown, path: string): unknown {
  let current = document;
  for (const segment of path.split(".")) {
    if (typeof current !== "object" || current === null || Array.isArray(current)) return undefined;
    if (!Object.prototype.hasOwnProperty.call(current, segment)) return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function isJsonContentType(value: string | string[] | undefined): boolean {
  const header = Array.isArray(value) ? value[0] : value;
  if (header === undefined) return false;
  const mediaType = header.split(";")[0]?.trim().toLowerCase();
  return (
    mediaType === "application/json" ||
    (mediaType !== undefined && mediaType.startsWith("application/") && mediaType.endsWith("+json"))
  );
}

export function createVersionCheck(request = requestTarget) {
  return async (
    target: ReleaseTarget,
    expectedVersion: string,
    policy: TargetPolicy,
  ): Promise<VersionCheckResult> => {
    const startedAt = Date.now();
    const evidence = { field: target.versionField, expected: expectedVersion, actual: null };

    try {
      const response = await request({ baseUrl: target.baseUrl, path: target.versionPath, policy });
      if (response.statusCode !== 200) {
        return {
          type: "version",
          status: "failed",
          code: "VERSION_HTTP_STATUS",
          message: "Version endpoint did not return HTTP 200.",
          durationMs: Date.now() - startedAt,
          version: evidence,
        };
      }
      if (!isJsonContentType(response.headers["content-type"])) {
        return {
          type: "version",
          status: "failed",
          code: "VERSION_CONTENT_TYPE",
          message: "Version endpoint did not return JSON.",
          durationMs: Date.now() - startedAt,
          version: evidence,
        };
      }

      let document: unknown;
      try {
        document = JSON.parse(response.body.toString("utf8"));
      } catch {
        return {
          type: "version",
          status: "failed",
          code: "VERSION_INVALID_JSON",
          message: "Version endpoint returned malformed JSON.",
          durationMs: Date.now() - startedAt,
          version: evidence,
        };
      }

      const actual = jsonField(document, target.versionField);
      if (actual === undefined) {
        return {
          type: "version",
          status: "failed",
          code: "VERSION_FIELD_MISSING",
          message: "Version field is missing from the response.",
          durationMs: Date.now() - startedAt,
          version: evidence,
        };
      }
      if (typeof actual !== "string" || actual.length === 0 || actual.length > 128) {
        return {
          type: "version",
          status: "failed",
          code: "VERSION_FIELD_INVALID",
          message: "Version field is not a valid bounded string.",
          durationMs: Date.now() - startedAt,
          version: evidence,
        };
      }

      const passed = actual === expectedVersion;
      return {
        type: "version",
        status: passed ? "passed" : "failed",
        code: passed ? "VERSION_OK" : "VERSION_MISMATCH",
        message: passed
          ? "Deployed version matches the release."
          : "Deployed version does not match the release.",
        durationMs: Date.now() - startedAt,
        version: { field: target.versionField, expected: expectedVersion, actual },
      };
    } catch (error) {
      return {
        type: "version",
        ...transportFailure("version", error),
        durationMs: Date.now() - startedAt,
        version: evidence,
      };
    }
  };
}
