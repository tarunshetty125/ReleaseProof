import { apiErrorResponseSchema, uuidSchema } from "@releaseproof/contracts";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/app.js";
import { createTestConfig, fixedNow, silentLogger } from "../helpers/config.js";

const origin = "http://localhost:5173";

function testApplication(ping: () => Promise<boolean> = async () => true) {
  return createApp({
    config: createTestConfig(),
    database: { ping },
    logger: silentLogger,
    now: fixedNow,
  });
}

describe("Express application foundation", () => {
  it("serves the exact healthy response without a manually opened listener", async () => {
    const response = await request(testApplication()).get("/api/health").expect(200);
    expect(response.body).toEqual({
      data: { status: "ok", database: "up", timestamp: "2026-12-17T08:30:00.000Z" },
    });
    expect(uuidSchema.safeParse(response.headers["x-request-id"]).success).toBe(true);
  });

  it("returns only the generic approved database error when health is down", async () => {
    const response = await request(testApplication(async () => false))
      .get("/api/health")
      .expect(503);
    expect(response.body.error.code).toBe("DATABASE_UNAVAILABLE");
    expect(response.body.error.message).toBe("Database is unavailable.");
    expect(response.body).not.toHaveProperty("data");
  });

  it("uses the approved route-not-found envelope", async () => {
    const response = await request(testApplication()).get("/api/does-not-exist").expect(404);
    expect(response.body).toEqual({
      error: { code: "NOT_FOUND", message: "Route not found." },
      requestId: response.headers["x-request-id"],
    });
    expect(apiErrorResponseSchema.parse(response.body).error.code).toBe("NOT_FOUND");
  });

  it("returns a safe malformed-JSON error", async () => {
    const response = await request(testApplication())
      .post("/api/does-not-exist")
      .set("Origin", origin)
      .set("Content-Type", "application/json")
      .send('{"broken"')
      .expect(400);
    expect(response.body.error.code).toBe("MALFORMED_JSON");
    expect(response.body.requestId).toBe(response.headers["x-request-id"]);
  });

  it("enforces exact Origin and Fetch Metadata rules", async () => {
    await request(testApplication()).post("/api/does-not-exist").expect(403);
    await request(testApplication())
      .post("/api/does-not-exist")
      .set("Origin", "https://evil.example")
      .expect(403);
    await request(testApplication())
      .post("/api/does-not-exist")
      .set("Origin", origin)
      .set("Sec-Fetch-Site", "cross-site")
      .expect(403);
    await request(testApplication()).post("/api/does-not-exist").set("Origin", origin).expect(404);
  });

  it("rejects non-JSON request bodies and oversized JSON", async () => {
    await request(testApplication())
      .post("/api/does-not-exist")
      .set("Origin", origin)
      .set("Content-Type", "text/plain")
      .send("not-json")
      .expect(415);

    const response = await request(testApplication())
      .post("/api/does-not-exist")
      .set("Origin", origin)
      .set("Content-Type", "application/json")
      .send({ value: "x".repeat(33 * 1024) })
      .expect(413);
    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("preserves a valid request ID and replaces an invalid one", async () => {
    const valid = "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142";
    const preserved = await request(testApplication())
      .get("/api/health")
      .set("X-Request-Id", valid);
    expect(preserved.headers["x-request-id"]).toBe(valid);

    const replaced = await request(testApplication())
      .get("/api/health")
      .set("X-Request-Id", "not-a-uuid");
    expect(uuidSchema.safeParse(replaced.headers["x-request-id"]).success).toBe(true);
    expect(replaced.headers["x-request-id"]).not.toBe("not-a-uuid");
  });

  it("sets security headers and does not expose internals", async () => {
    const response = await request(testApplication()).get("/api/health");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toContain("mongodb");
  });

  it("hides unexpected exception details and secrets", async () => {
    const secret = "mongodb://user:password@internal.example/secret";
    const response = await request(
      testApplication(async () => {
        throw new Error(`Connection failed: ${secret}`);
      }),
    )
      .get("/api/health")
      .expect(500);
    expect(response.body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(response.body)).not.toContain(secret);
    expect(JSON.stringify(response.body)).not.toContain("Connection failed");
    expect(response.body).not.toHaveProperty("stack");
  });

  it("gates internal demo routes behind DEMO_TARGETS_ENABLED", async () => {
    await request(testApplication()).get("/internal/demo-targets/healthy/health").expect(404);

    const demoApp = createApp({
      config: createTestConfig({ DEMO_TARGETS_ENABLED: "true" }),
      database: { ping: async () => true },
      logger: silentLogger,
      now: fixedNow,
    });

    const healthyHealth = await request(demoApp)
      .get("/internal/demo-targets/healthy/health")
      .expect(200);
    expect(healthyHealth.body).toEqual({ status: "ok" });

    const healthyVersion = await request(demoApp)
      .get("/internal/demo-targets/healthy/version")
      .expect(200);
    expect(healthyVersion.body).toEqual({ version: "1.4.0" });

    const wrongVersion = await request(demoApp)
      .get("/internal/demo-targets/wrong-version/version")
      .expect(200);
    expect(wrongVersion.body).toEqual({ version: "1.3.0" });

    const unhealthy = await request(demoApp)
      .get("/internal/demo-targets/unhealthy/health")
      .expect(503);
    expect(unhealthy.body).toEqual({ status: "down" });

    await request(demoApp).get("/internal/demo-targets/unknown/health").expect(404);
  });
});
