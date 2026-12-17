import { describe, expect, it } from "vitest";

import { EXAMPLE_JWT_SECRET, loadEnvironment } from "../../src/config/env.js";

const validBase = {
  NODE_ENV: "development",
  MONGODB_URI: "mongodb://localhost:27017/releaseproof_dev",
  APP_ORIGIN: "http://localhost:5173",
  JWT_SECRET: "development-secret-with-at-least-32-bytes",
};

describe("loadEnvironment", () => {
  it("parses approved development settings and defaults", () => {
    const config = loadEnvironment(validBase);
    expect(config.PORT).toBe(5000);
    expect(config.DEMO_TARGETS_ENABLED).toBe(false);
    expect(config.ALLOWED_PUBLIC_TARGET_BASE_URLS).toEqual([]);
    expect(config.TRUST_PROXY_HOPS).toBe(0);
  });

  it("parses boolean and comma-separated settings", () => {
    const config = loadEnvironment({
      ...validBase,
      DEMO_TARGETS_ENABLED: "true",
      ALLOWED_PUBLIC_TARGET_BASE_URLS: "https://api.example.com, https://status.example.com/base",
    });
    expect(config.DEMO_TARGETS_ENABLED).toBe(true);
    expect(config.ALLOWED_PUBLIC_TARGET_BASE_URLS).toEqual([
      "https://api.example.com",
      "https://status.example.com/base",
    ]);
  });

  it.each([
    {},
    { ...validBase, MONGODB_URI: undefined },
    { ...validBase, MONGODB_URI: "http://localhost:27017/db" },
    { ...validBase, JWT_SECRET: "short" },
    { ...validBase, PORT: "0" },
    { ...validBase, PORT: "70000" },
    { ...validBase, LOG_LEVEL: "verbose" },
    { ...validBase, DEMO_TARGETS_ENABLED: "yes" },
  ])("rejects missing or invalid configuration %#", (value) => {
    expect(() => loadEnvironment(value)).toThrow();
  });

  it("accepts valid production settings", () => {
    const config = loadEnvironment({
      ...validBase,
      NODE_ENV: "production",
      MONGODB_URI: "mongodb+srv://db.example.com/releaseproof_prod",
      APP_ORIGIN: "https://releaseproof.example.com",
      JWT_SECRET: "a".repeat(32),
      TRUST_PROXY_HOPS: "1",
    });
    expect(config.NODE_ENV).toBe("production");
    expect(config.TRUST_PROXY_HOPS).toBe(1);
  });

  it.each([
    { TRUST_PROXY_HOPS: "0" },
    { APP_ORIGIN: "http://releaseproof.example.com", TRUST_PROXY_HOPS: "1" },
    { JWT_SECRET: EXAMPLE_JWT_SECRET, TRUST_PROXY_HOPS: "1" },
  ])("rejects unsafe production configuration %#", (overrides) => {
    expect(() =>
      loadEnvironment({
        ...validBase,
        NODE_ENV: "production",
        APP_ORIGIN: "https://releaseproof.example.com",
        JWT_SECRET: "a".repeat(32),
        ...overrides,
      }),
    ).toThrow();
  });

  it("does not include secret values in validation errors", () => {
    const secret = "super-secret-value-that-must-not-appear-in-errors";
    let message = "";
    try {
      loadEnvironment({ ...validBase, JWT_SECRET: secret, MONGODB_URI: "not-a-mongodb-uri" });
    } catch (error) {
      message = String(error);
    }
    expect(message).not.toContain(secret);
    expect(message).not.toContain("not-a-mongodb-uri");
  });
});
