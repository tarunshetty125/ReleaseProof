import { describe, expect, it } from "vitest";

import {
  createReleaseRequestSchema,
  releaseDtoSchema,
  releaseListQuerySchema,
  requiredConfigKeysSchema,
  updateReleaseRequestSchema,
} from "../src/index.js";

const target = {
  baseUrl: "http://backend:5000/internal/demo-targets/healthy",
  healthPath: "/health",
  expectedHealthStatus: 200,
  versionPath: "/version",
  versionField: "version",
};

const createInput = {
  serviceId: "665000000000000000000010",
  version: "1.4.0",
  environment: "staging",
  target,
  requiredConfigKeys: ["APP_MODE", "REGION", "MAX_CONNECTIONS"],
};

describe("release contracts", () => {
  it("accepts the approved release creation contract", () => {
    expect(createReleaseRequestSchema.parse(createInput)).toEqual(createInput);
  });

  it("rejects unknown fields and invalid release properties", () => {
    expect(
      createReleaseRequestSchema.safeParse({ ...createInput, owner: "other-user" }).success,
    ).toBe(false);
    expect(
      createReleaseRequestSchema.safeParse({ ...createInput, environment: "qa" }).success,
    ).toBe(false);
    expect(
      createReleaseRequestSchema.safeParse({ ...createInput, version: "bad version" }).success,
    ).toBe(false);
    expect(
      createReleaseRequestSchema.safeParse({
        ...createInput,
        target: { ...target, expectedHealthStatus: 500 },
      }).success,
    ).toBe(false);
  });

  it("validates required configuration keys and rejects unsafe values", () => {
    expect(requiredConfigKeysSchema.parse(["APP_MODE", "server.port"])).toEqual([
      "APP_MODE",
      "server.port",
    ]);
    expect(requiredConfigKeysSchema.safeParse([]).success).toBe(false);
    expect(requiredConfigKeysSchema.safeParse(["DUPLICATE", "DUPLICATE"]).success).toBe(false);
    expect(requiredConfigKeysSchema.safeParse(["__proto__"]).success).toBe(false);
    expect(requiredConfigKeysSchema.safeParse(["API_KEY"]).success).toBe(false);
    expect(requiredConfigKeysSchema.safeParse(["database.password"]).success).toBe(false);
    expect(
      requiredConfigKeysSchema.safeParse(Array.from({ length: 21 }, (_, index) => `KEY_${index}`))
        .success,
    ).toBe(false);
  });

  it("requires at least one update field and keeps service immutable", () => {
    expect(updateReleaseRequestSchema.safeParse({}).success).toBe(false);
    expect(
      updateReleaseRequestSchema.safeParse({ serviceId: "665000000000000000000099" }).success,
    ).toBe(false);
    expect(updateReleaseRequestSchema.parse({ version: "1.5.0" })).toEqual({ version: "1.5.0" });
  });

  it("supports only documented list filters and sorting", () => {
    expect(releaseListQuerySchema.parse({ verificationStatus: "unverified" })).toEqual({
      page: 1,
      limit: 20,
      sort: "-createdAt",
      verificationStatus: "unverified",
    });
    expect(releaseListQuerySchema.safeParse({ verificationStatus: "warning" }).success).toBe(false);
    expect(releaseListQuerySchema.safeParse({ sort: "owner" }).success).toBe(false);
  });

  it("returns truthful unverified/no-run DTOs without internal fields", () => {
    const dto = {
      id: "665000000000000000000020",
      service: { id: createInput.serviceId, name: "Billing API" },
      version: createInput.version,
      environment: createInput.environment,
      target,
      requiredConfigKeys: createInput.requiredConfigKeys,
      verificationStatus: "unverified",
      latestRun: null,
      createdAt: "2026-12-17T08:00:00.000Z",
      updatedAt: "2026-12-17T08:00:00.000Z",
    };
    expect(releaseDtoSchema.parse(dto)).toEqual(dto);
    expect(releaseDtoSchema.safeParse({ ...dto, owner: "hidden" }).success).toBe(false);
    const latestRun = {
      id: "665000000000000000000030",
      status: "completed",
      verdict: "passed",
      startedAt: "2026-12-17T08:20:00.000Z",
      completedAt: "2026-12-17T08:20:00.025Z",
      durationMs: 25,
      summary: { total: 3, passed: 3, failed: 0, error: 0, pending: 0 },
    };
    expect(
      releaseDtoSchema.parse({ ...dto, verificationStatus: "passed", latestRun })
        .verificationStatus,
    ).toBe("passed");
    expect(releaseDtoSchema.safeParse({ ...dto, verificationStatus: "passed" }).success).toBe(
      false,
    );
    expect(releaseDtoSchema.safeParse({ ...dto, latestRun: {} }).success).toBe(false);
  });
});
