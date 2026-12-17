import { describe, expect, it } from "vitest";

import {
  createTargetPolicy,
  validateReleaseTarget,
  buildTargetRequestUrl,
} from "../../src/modules/target/target.policy.js";
import { createTestConfig } from "../helpers/config.js";

function policy() {
  return createTargetPolicy(
    createTestConfig({
      DEMO_TARGETS_ENABLED: "true",
      ALLOWED_PUBLIC_TARGET_BASE_URLS:
        "https://api.example.com,https://status.example.com/releaseproof",
    }),
  );
}

describe("target URL and allowlist policy", () => {
  it("accepts allowlisted HTTPS targets and normalizes host casing", () => {
    expect(
      validateReleaseTarget({ baseUrl: "https://API.example.com/service" }, policy()).origin,
    ).toBe("https://api.example.com");
    expect(
      validateReleaseTarget(
        { baseUrl: "https://status.example.com/releaseproof/service" },
        policy(),
      ).basePath,
    ).toBe("/releaseproof/service");
  });

  it.each([
    "https://unlisted.example.com/service",
    "http://api.example.com/service",
    "https://api.example.com:444/service",
    "https://user:password@api.example.com/service",
    "https://api.example.com/service?token=secret",
    "https://api.example.com/service#fragment",
    "https://api.example.com\\service",
    "https://api.example.com/service%2Fhealth",
    "https://api.example.com/service%5Chealth",
    "https://api.example.com/service/../admin",
    "https://api.example.com/service/%2e%2e/admin",
    "https://api.example.com/service%252fadmin",
    "https://api.example.com/service%zz",
    "https://api.example.com.evil.test/service",
    "https://status.example.com/releaseproof-evil/service",
    "https://2130706433/service",
  ])("rejects unsafe or unlisted target %s", (baseUrl) => {
    expect(() => validateReleaseTarget({ baseUrl }, policy())).toThrow();
  });

  it("accepts a public IP literal only when explicitly allowlisted", () => {
    const ipPolicy = createTargetPolicy(
      createTestConfig({ ALLOWED_PUBLIC_TARGET_BASE_URLS: "https://8.8.8.8" }),
    );
    expect(validateReleaseTarget({ baseUrl: "https://8.8.8.8" }, ipPolicy).hostname).toBe(
      "8.8.8.8",
    );
  });

  it("enforces exact scenario roots for persistence and bounded paths for transport", () => {
    for (const scenario of ["healthy", "wrong-version", "unhealthy"]) {
      const baseUrl = `http://backend:5000/internal/demo-targets/${scenario}`;
      expect(validateReleaseTarget({ baseUrl }, policy()).basePath).toContain(scenario);
      expect(buildTargetRequestUrl(baseUrl, "/health", policy()).basePath).toBe(
        `/internal/demo-targets/${scenario}/health`,
      );
    }
  });

  it.each([
    "http://backend:5000/internal/demo-targets",
    "http://backend:5000/internal/demo-targets/unknown",
    "http://backend:5000/internal/demo-targets-evil/healthy",
    "http://127.0.0.1:5000/internal/demo-targets/healthy",
    "http://private.internal:5000/internal/demo-targets/healthy",
    "https://backend:5000/internal/demo-targets/healthy",
    "http://backend:5001/internal/demo-targets/healthy",
  ])("rejects an invalid demo target %s", (baseUrl) => {
    expect(() => validateReleaseTarget({ baseUrl }, policy())).toThrow();
  });

  it("rejects unsafe public allowlist and demo configuration", () => {
    expect(() =>
      createTargetPolicy(
        createTestConfig({ ALLOWED_PUBLIC_TARGET_BASE_URLS: "http://api.example.com" }),
      ),
    ).toThrow();
    expect(() =>
      createTargetPolicy(
        createTestConfig({
          DEMO_TARGETS_ENABLED: "true",
          DEMO_TARGET_BASE_URL: "http://evil:5000/internal/demo-targets",
        }),
      ),
    ).toThrow();
    expect(() =>
      createTargetPolicy(
        createTestConfig({
          DEMO_TARGETS_ENABLED: "true",
          DEMO_TARGET_BASE_URL: "http://backend:5000/other",
        }),
      ),
    ).toThrow();
  });

  it("rejects traversal and encoded components in request paths", () => {
    for (const path of [
      "//evil.test",
      "/../admin",
      "/%2e%2e/admin",
      "/health?x=1",
      "/health#x",
      "/health\\admin",
    ]) {
      expect(() =>
        buildTargetRequestUrl("https://api.example.com/service", path, policy()),
      ).toThrow();
    }
  });
});
