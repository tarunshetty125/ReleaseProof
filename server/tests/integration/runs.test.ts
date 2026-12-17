import { createServer, type Server } from "node:http";
import type { Express } from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { DatabaseManager } from "../../src/config/database.js";
import { getReleaseModel } from "../../src/modules/release/release.model.js";
import { getRunModel } from "../../src/modules/run/run.model.js";
import { createRunRepository } from "../../src/modules/run/run.repository.js";
import {
  createResourceTestApplication,
  registerResourceUser,
  releaseInput,
} from "../helpers/resources.js";
import { testOrigin } from "../helpers/auth.js";

let mongo: MongoMemoryServer;
let targetServer: Server;
let sequence = 0;
let healthDelayMs = 0;
let healthRequests = 0;
let versionRequests = 0;
const databases: DatabaseManager[] = [];

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  targetServer = createServer((request, response) => {
    const match = request.url?.match(
      /^\/internal\/demo-targets\/(healthy|wrong-version|unhealthy)\/(health|version)$/,
    );
    if (match === null || match === undefined) {
      response.writeHead(404, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ error: "not found" }));
      return;
    }
    const [, scenario, operation] = match;
    const send = () => {
      response.setHeader("Content-Type", "application/json");
      if (operation === "health") {
        healthRequests += 1;
        response.statusCode = scenario === "unhealthy" ? 503 : 200;
        response.end(JSON.stringify({ status: scenario === "unhealthy" ? "down" : "ok" }));
      } else {
        versionRequests += 1;
        response.end(JSON.stringify({ version: scenario === "wrong-version" ? "1.3.0" : "1.4.0" }));
      }
    };
    if (operation === "health" && healthDelayMs > 0) setTimeout(send, healthDelayMs);
    else send();
  });
  await new Promise<void>((resolve) => targetServer.listen(5000, "127.0.0.1", resolve));
});

afterEach(async () => {
  healthDelayMs = 0;
  healthRequests = 0;
  versionRequests = 0;
  await Promise.all(databases.splice(0).map((database) => database.disconnect()));
});

afterAll(async () => {
  await mongo.stop();
  await new Promise<void>((resolve, reject) => {
    targetServer.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
});

async function makeApp() {
  sequence += 1;
  const result = await createResourceTestApplication(
    mongo.getUri(`releaseproof_runs_${sequence}`),
    {
      DEMO_TARGET_BASE_URL: "http://localhost:5000/internal/demo-targets",
    },
  );
  databases.push(result.database);
  return result;
}

async function setupRelease(app: Express, scenario = "healthy") {
  const { cookie, user } = await registerResourceUser(app);
  const service = await request(app)
    .post("/api/services")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({ name: "Run Service" })
    .expect(201);
  const serviceId = service.body.data.service.id as string;
  const release = await request(app)
    .post("/api/releases")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({
      serviceId,
      ...releaseInput,
      target: {
        ...releaseInput.target,
        baseUrl: `http://localhost:5000/internal/demo-targets/${scenario}`,
      },
    })
    .expect(201);
  return { cookie, releaseId: release.body.data.release.id as string, serviceId, ownerId: user.id };
}

function runRequest(
  app: Express,
  cookie: string,
  releaseId: string,
  key: string,
  configuration: Record<string, unknown> = {},
) {
  return request(app)
    .post(`/api/releases/${releaseId}/runs`)
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .set("Idempotency-Key", key)
    .send({
      configuration: {
        APP_MODE: "staging",
        REGION: "ap-south-1",
        MAX_CONNECTIONS: 25,
        ...configuration,
      },
    });
}

describe("verification runs", () => {
  it("creates and completes a passing run and derives release status", async () => {
    const { app } = await makeApp();
    const { cookie, releaseId } = await setupRelease(app);
    const response = await runRequest(
      app,
      cookie,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151142",
    ).expect(201);
    expect(response.body.data.run.verdict).toBe("passed");
    expect(response.body.data.run.summary).toEqual({
      total: 3,
      passed: 3,
      failed: 0,
      error: 0,
      pending: 0,
    });
    expect(response.body.data.run.lockToken).toBeUndefined();
    expect(response.body.data.run.leaseExpiresAt).toBeUndefined();
    expect(response.body.data.run.idempotencyKey).toBeUndefined();

    const release = await request(app)
      .get(`/api/releases/${releaseId}`)
      .set("Cookie", cookie)
      .expect(200);
    expect(release.body.data.release.verificationStatus).toBe("passed");
    expect(release.body.data.release.latestRun.verdict).toBe("passed");
  });

  it("returns failed business evidence for wrong version and invalid configuration", async () => {
    const { app, database } = await makeApp();
    const wrong = await setupRelease(app, "wrong-version");
    const wrongVersion = await runRequest(
      app,
      wrong.cookie,
      wrong.releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151143",
    ).expect(201);
    expect(wrongVersion.body.data.run.verdict).toBe("failed");
    expect(wrongVersion.body.data.run.checks[1].code).toBe("VERSION_MISMATCH");

    const invalidConfig = await runRequest(
      app,
      wrong.cookie,
      wrong.releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151144",
      {
        REGION: "CHANGE_ME",
      },
    ).expect(201);
    expect(invalidConfig.body.data.run.verdict).toBe("failed");
    expect(invalidConfig.body.data.run.checks[2].code).toBe("CONFIGURATION_INVALID");

    const stored = await getRunModel(database.connection)
      .findById(invalidConfig.body.data.run.id)
      .exec();
    expect(JSON.stringify(stored)).not.toContain("CHANGE_ME");
  });

  it("fails closed with error evidence when a saved target becomes invalid", async () => {
    const { app, database } = await makeApp();
    const { cookie, releaseId } = await setupRelease(app);
    await getReleaseModel(database.connection).updateOne(
      { _id: releaseId },
      { $set: { "target.baseUrl": "http://localhost:5000/internal/demo-targets/unknown" } },
    );
    const response = await runRequest(
      app,
      cookie,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151145",
    ).expect(201);
    expect(response.body.data.run.verdict).toBe("error");
    expect(response.body.data.run.checks[0].code).toBe("TARGET_BLOCKED");
    expect(response.body.data.run.checks[1].code).toBe("TARGET_BLOCKED");
    expect(response.body.data.run.checks[2].status).toBe("passed");
  });

  it("retrieves a completed result for a repeated idempotency key without re-executing", async () => {
    const { app } = await makeApp();
    const { cookie, releaseId } = await setupRelease(app);
    const key = "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151146";
    const first = await runRequest(app, cookie, releaseId, key).expect(201);
    const second = await runRequest(app, cookie, releaseId, key).expect(200);
    expect(second.body.data.run.id).toBe(first.body.data.run.id);
    expect(healthRequests).toBe(1);
    expect(versionRequests).toBe(1);
  });

  it("enforces same-key and different-key concurrent submission rules", async () => {
    const { app } = await makeApp();
    const { cookie, releaseId } = await setupRelease(app);
    healthDelayMs = 50;
    const sameKey = "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151147";
    const sameResults = await Promise.all([
      runRequest(app, cookie, releaseId, sameKey),
      runRequest(app, cookie, releaseId, sameKey),
    ]);
    const statuses = sameResults.map((response) => response.status);
    expect(statuses).toContain(201);
    expect(statuses.some((status) => status === 200 || status === 202)).toBe(true);
    expect(healthRequests).toBe(1);

    healthDelayMs = 50;
    const keyA = "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151148";
    const keyB = "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151149";
    const different = await Promise.all([
      runRequest(app, cookie, releaseId, keyA),
      runRequest(app, cookie, releaseId, keyB),
    ]);
    expect(different.map((response) => response.status).sort()).toEqual([201, 409]);
    const rejectedKey = different[0].status === 409 ? keyA : keyB;
    await runRequest(app, cookie, releaseId, rejectedKey).expect(201);
  });

  it("enforces run retrieval ownership and resource validation", async () => {
    const { app } = await makeApp();
    const owner = await setupRelease(app);
    const other = await registerResourceUser(app, "other@releaseproof.local");
    const created = await runRequest(
      app,
      owner.cookie,
      owner.releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb15114a",
    ).expect(201);
    await request(app)
      .get(`/api/runs/${created.body.data.run.id}`)
      .set("Cookie", other.cookie)
      .expect(404);
    await request(app)
      .get("/api/runs/665000000000000000000099")
      .set("Cookie", owner.cookie)
      .expect(404);
    const invalid = await request(app)
      .get("/api/runs/not-an-id")
      .set("Cookie", owner.cookie)
      .expect(400);
    expect(invalid.body.error.code).toBe("INVALID_RESOURCE_ID");
  });

  it("preserves historical snapshots after release edits and fences completed runs", async () => {
    const { app, database } = await makeApp();
    const { cookie, releaseId, ownerId } = await setupRelease(app, "wrong-version");
    const first = await runRequest(
      app,
      cookie,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb15114b",
    ).expect(201);
    await request(app)
      .patch(`/api/releases/${releaseId}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ version: "1.5.0" })
      .expect(200);
    const second = await runRequest(
      app,
      cookie,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb15114c",
    ).expect(201);
    expect(first.body.data.run.releaseSnapshot.version).toBe("1.4.0");
    expect(second.body.data.run.releaseSnapshot.version).toBe("1.5.0");

    const repository = createRunRepository(database.connection);
    const stale = await repository.finalizeRunning({
      ownerId,
      runId: second.body.data.run.id,
      lockToken: "stale-token",
      verdict: "passed",
      checks: second.body.data.run.checks,
      summary: second.body.data.run.summary,
      completedAt: new Date(),
      durationMs: 1,
    });
    expect(stale).toBeNull();
  });

  it("rejects sensitive configuration without creating a run", async () => {
    const { app, database } = await makeApp();
    const { cookie, releaseId } = await setupRelease(app);
    const response = await runRequest(
      app,
      cookie,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb15114d",
      {
        API_KEY: "secret-value",
      },
    ).expect(422);
    expect(response.body.error.code).toBe("SENSITIVE_CONFIGURATION_REJECTED");
    await expect(getRunModel(database.connection).countDocuments()).resolves.toBe(0);
  });

  it("filters releases by actual latest-run verdict", async () => {
    const { app } = await makeApp();
    const { cookie, releaseId } = await setupRelease(app);
    await runRequest(app, cookie, releaseId, "e6f1c0e5-2c0b-4c3a-8ba4-a853eb15114e").expect(201);
    const passed = await request(app)
      .get("/api/releases?verificationStatus=passed")
      .set("Cookie", cookie)
      .expect(200);
    expect(passed.body.data).toHaveLength(1);
    const failed = await request(app)
      .get("/api/releases?verificationStatus=failed")
      .set("Cookie", cookie)
      .expect(200);
    expect(failed.body.data).toEqual([]);
  });
});
