import { describe, expect, it } from "vitest";

import { evaluateConfiguration } from "../../src/modules/readiness/configuration.check.js";

const required = ["APP_MODE", "REGION", "MAX_CONNECTIONS", "FEATURE_ENABLED", "server.port"];

describe("configuration readiness check", () => {
  it("accepts valid scalar values, false, and zero", () => {
    const result = evaluateConfiguration(
      {
        APP_MODE: "staging",
        REGION: "ap-south-1",
        MAX_CONNECTIONS: 0,
        FEATURE_ENABLED: false,
        server: { port: 5000 },
      },
      required,
    );
    expect(result.status).toBe("passed");
    expect(result.configuration.findings).toEqual([]);
  });

  it("reports missing, empty, placeholder, and invalid-type findings without values", () => {
    const result = evaluateConfiguration(
      {
        APP_MODE: null,
        REGION: "CHANGE_ME",
        MAX_CONNECTIONS: "TODO",
        FEATURE_ENABLED: [],
        server: { port: 5000 },
      },
      [...required, "MISSING_KEY"],
    );
    expect(result.status).toBe("failed");
    expect(result.configuration.findings).toEqual([
      { key: "APP_MODE", reason: "empty" },
      { key: "REGION", reason: "placeholder" },
      { key: "MAX_CONNECTIONS", reason: "placeholder" },
      { key: "FEATURE_ENABLED", reason: "invalid_type" },
      { key: "MISSING_KEY", reason: "missing" },
    ]);
    expect(JSON.stringify(result)).not.toContain("CHANGE_ME");
  });

  it("does not traverse prototype properties", () => {
    const result = evaluateConfiguration(
      { APP_MODE: "staging", REGION: "x", MAX_CONNECTIONS: 1, FEATURE_ENABLED: true, server: {} },
      required,
    );
    expect(result.configuration.findings).toContainEqual({ key: "server.port", reason: "missing" });
  });
});
