import { describe, expect, it, vi } from "vitest";

import { createHealthCheck } from "../../src/modules/readiness/health.check.js";
import { createVersionCheck } from "../../src/modules/readiness/version.check.js";
import { TargetError } from "../../src/modules/target/target.errors.js";
import type { ReleaseTarget } from "@releaseproof/contracts";
import type { TargetPolicy, TargetResponse } from "../../src/modules/target/target.types.js";

const target: ReleaseTarget = {
  baseUrl: "http://backend:5000/internal/demo-targets/healthy",
  healthPath: "/health",
  expectedHealthStatus: 200,
  versionPath: "/version",
  versionField: "version",
};
const policy: TargetPolicy = { publicBases: [] };

function response(
  statusCode: number,
  body = "",
  contentType = "application/json",
): () => Promise<TargetResponse> {
  return async () => ({
    statusCode,
    headers: contentType === "" ? {} : { "content-type": contentType },
    body: Buffer.from(body),
  });
}

function runVersion(
  request: () => Promise<TargetResponse>,
  releaseTarget: ReleaseTarget,
  expectedVersion: string,
  targetPolicy: TargetPolicy,
) {
  return createVersionCheck(request)(releaseTarget, expectedVersion, targetPolicy);
}

describe("health check", () => {
  it("passes only the configured expected status", async () => {
    expect((await createHealthCheck(response(200))(target, policy)).status).toBe("passed");
    const mismatch = await createHealthCheck(response(204))(target, policy);
    expect(mismatch.status).toBe("failed");
    expect(mismatch.code).toBe("HEALTH_STATUS_MISMATCH");
  });

  it.each([201, 204, 399])("passes expected status %s only on exact match", async (status) => {
    const matching = await createHealthCheck(response(status))(
      { ...target, expectedHealthStatus: status },
      policy,
    );
    expect(matching.status).toBe("passed");
    const mismatch = await createHealthCheck(response(200))(
      { ...target, expectedHealthStatus: status },
      policy,
    );
    expect(mismatch.status).toBe("failed");
  });

  it("allows an expected 302 response without following it", async () => {
    const request = vi.fn(async () => ({
      statusCode: 302,
      headers: { location: "http://localhost:5000/internal/demo-targets/unhealthy/health" },
      body: Buffer.from(""),
    }));
    const result = await createHealthCheck(request)(
      { ...target, expectedHealthStatus: 302 },
      policy,
    );
    expect(result.status).toBe("passed");
    expect(result.http.actualStatus).toBe(302);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ allowRedirectResponse: true }));

    const mismatch = await createHealthCheck(response(200))(
      { ...target, expectedHealthStatus: 302 },
      policy,
    );
    expect(mismatch.status).toBe("failed");
  });

  it("maps timeout and blocked transport failures safely", async () => {
    const timeout = async () => {
      throw new TargetError("TARGET_TIMEOUT", "timeout");
    };
    expect((await createHealthCheck(timeout)(target, policy)).status).toBe("failed");
    const blocked = async () => {
      throw new TargetError("TARGET_NOT_ALLOWED", "blocked");
    };
    expect((await createHealthCheck(blocked)(target, policy)).status).toBe("error");
  });
});

describe("version check", () => {
  it("accepts an exact version match", async () => {
    const result = await runVersion(
      response(200, JSON.stringify({ version: "1.4.0" })),
      target,
      "1.4.0",
      policy,
    );
    expect(result.status).toBe("passed");
  });

  it("rejects mismatch, non-200, invalid content, and missing fields", async () => {
    expect(
      (
        await runVersion(
          response(200, JSON.stringify({ version: "1.3.0" })),
          target,
          "1.4.0",
          policy,
        )
      ).code,
    ).toBe("VERSION_MISMATCH");
    expect((await runVersion(response(503), target, "1.4.0", policy)).code).toBe(
      "VERSION_HTTP_STATUS",
    );
    expect(
      (await runVersion(response(200, "{}", "text/plain"), target, "1.4.0", policy)).code,
    ).toBe("VERSION_CONTENT_TYPE");
    expect((await runVersion(response(200, "not-json"), target, "1.4.0", policy)).code).toBe(
      "VERSION_INVALID_JSON",
    );
    expect((await runVersion(response(200, "{}"), target, "1.4.0", policy)).code).toBe(
      "VERSION_FIELD_MISSING",
    );
    expect(
      (await runVersion(response(200, JSON.stringify({ version: 14 })), target, "1.4.0", policy))
        .code,
    ).toBe("VERSION_FIELD_INVALID");
  });

  it("keeps version checks restricted to HTTP 200", async () => {
    const request = vi.fn(response(302));
    const result = await runVersion(request, target, "1.4.0", policy);
    expect(result.code).toBe("VERSION_HTTP_STATUS");
    expect(request).toHaveBeenCalledWith(
      expect.not.objectContaining({ allowRedirectResponse: true }),
    );
  });

  it("supports nested version fields and maps transport failure", async () => {
    const nested = { ...target, versionField: "build.version" };
    const result = await runVersion(
      response(200, JSON.stringify({ build: { version: "1.4.0" } })),
      nested,
      "1.4.0",
      policy,
    );
    expect(result.status).toBe("passed");
    const timeout = async () => {
      throw new TargetError("TARGET_TIMEOUT", "timeout");
    };
    expect((await runVersion(timeout, target, "1.4.0", policy)).status).toBe("failed");
  });
});
