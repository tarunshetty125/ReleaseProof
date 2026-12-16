import { describe, expect, it } from "vitest";

import {
  configurationInputSchema,
  createRunRequestSchema,
  idempotencyKeySchema,
  runDtoSchema,
} from "../src/index.js";

const snapshot = {
  releaseId: "665000000000000000000020",
  serviceId: "665000000000000000000010",
  version: "1.4.0",
  environment: "staging",
  target: {
    baseUrl: "http://backend:5000/internal/demo-targets/healthy",
    healthPath: "/health",
    expectedHealthStatus: 200,
    versionPath: "/version",
    versionField: "version",
  },
  requiredConfigKeys: ["APP_MODE", "REGION"],
};

const completedRun = {
  id: "665000000000000000000030",
  release: snapshot.releaseId,
  status: "completed",
  verdict: "passed",
  releaseSnapshot: snapshot,
  checks: [
    {
      type: "health",
      status: "passed",
      code: "HEALTH_OK",
      message: "Healthy.",
      durationMs: 1,
      http: { expectedStatus: 200, actualStatus: 200 },
    },
    {
      type: "version",
      status: "passed",
      code: "VERSION_OK",
      message: "Version matches.",
      durationMs: 1,
      version: { field: "version", expected: "1.4.0", actual: "1.4.0" },
    },
    {
      type: "configuration",
      status: "passed",
      code: "CONFIGURATION_OK",
      message: "Configuration is valid.",
      durationMs: 0,
      configuration: { requiredKeys: ["APP_MODE", "REGION"], findings: [] },
    },
  ],
  summary: { total: 3, passed: 3, failed: 0, error: 0, pending: 0 },
  startedAt: "2026-12-17T08:20:00.000Z",
  completedAt: "2026-12-17T08:20:00.025Z",
  durationMs: 25,
};

describe("run input contracts", () => {
  it("accepts valid configuration and idempotency keys", () => {
    expect(
      createRunRequestSchema.parse({
        configuration: { APP_MODE: "staging", REGION: "ap-south-1", MAX_CONNECTIONS: 25 },
      }),
    ).toEqual({
      configuration: { APP_MODE: "staging", REGION: "ap-south-1", MAX_CONNECTIONS: 25 },
    });
    expect(idempotencyKeySchema.parse("e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142")).toBe(
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142",
    );
  });

  it("rejects sensitive and prototype-related keys", () => {
    expect(configurationInputSchema.safeParse({ API_KEY: "secret-value" }).success).toBe(false);
    expect(() =>
      configurationInputSchema.parse(JSON.parse('{"__proto__":{"polluted":true}}')),
    ).toThrow();
    expect(configurationInputSchema.safeParse({ nested: { password: "secret" } }).success).toBe(
      false,
    );
  });

  it("rejects oversized, excessive-depth, and excessive-key configuration", () => {
    expect(configurationInputSchema.safeParse({ value: "x".repeat(17 * 1024) }).success).toBe(
      false,
    );
    const deep = { a: { b: { c: { d: { e: { f: { g: { h: { i: 1 } } } } } } } } };
    expect(configurationInputSchema.safeParse(deep).success).toBe(false);
    const manyKeys = Object.fromEntries(
      Array.from({ length: 201 }, (_, index) => [`KEY_${index}`, index]),
    );
    expect(configurationInputSchema.safeParse(manyKeys).success).toBe(false);
  });

  it("rejects unknown request fields and malformed JSON values", () => {
    expect(createRunRequestSchema.safeParse({ configuration: {}, extra: true }).success).toBe(
      false,
    );
    expect(configurationInputSchema.safeParse({ value: Number.NaN }).success).toBe(false);
    expect(configurationInputSchema.safeParse({ value: Number.POSITIVE_INFINITY }).success).toBe(
      false,
    );
  });
});

describe("run DTO contract", () => {
  it("accepts a complete public run", () => {
    expect(runDtoSchema.parse(completedRun)).toEqual(completedRun);
  });

  it("rejects internal fields and invalid check evidence", () => {
    expect(runDtoSchema.safeParse({ ...completedRun, lockToken: "hidden" }).success).toBe(false);
    expect(runDtoSchema.safeParse({ ...completedRun, leaseExpiresAt: "hidden" }).success).toBe(
      false,
    );
    expect(runDtoSchema.safeParse({ ...completedRun, idempotencyKey: "hidden" }).success).toBe(
      false,
    );
    expect(
      runDtoSchema.safeParse({ ...completedRun, checks: completedRun.checks.slice(0, 2) }).success,
    ).toBe(false);
    expect(runDtoSchema.safeParse({ ...completedRun, verdict: "warning" }).success).toBe(false);
  });

  it("supports nullable completion fields but not undefined", () => {
    expect(
      runDtoSchema.parse({ ...completedRun, completedAt: null, durationMs: null }),
    ).toMatchObject({
      completedAt: null,
      durationMs: null,
    });
    expect(runDtoSchema.safeParse({ ...completedRun, completedAt: undefined }).success).toBe(false);
  });
});
