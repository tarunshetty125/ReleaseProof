import type { Express } from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { DatabaseManager } from "../../src/config/database.js";
import { getReleaseModel } from "../../src/modules/release/release.model.js";
import {
  createResourceTestApplication,
  registerResourceUser,
  releaseInput,
} from "../helpers/resources.js";
import { testOrigin } from "../helpers/auth.js";

let mongo: MongoMemoryServer;
let sequence = 0;
const databases: DatabaseManager[] = [];

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
});
afterEach(async () => {
  await Promise.all(databases.splice(0).map((database) => database.disconnect()));
});
afterAll(async () => {
  await mongo.stop();
});

async function makeApp(overrides: NodeJS.ProcessEnv = {}) {
  sequence += 1;
  const result = await createResourceTestApplication(
    mongo.getUri(`releaseproof_target_release_${sequence}`),
    overrides,
  );
  databases.push(result.database);
  return result;
}

async function setupUser(app: Express) {
  const { cookie } = await registerResourceUser(app);
  const service = await request(app)
    .post("/api/services")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({ name: "Target Service" })
    .expect(201);
  return { cookie, serviceId: service.body.data.service.id as string };
}

function createRelease(
  app: Express,
  cookie: string,
  serviceId: string,
  target: Record<string, unknown>,
) {
  return request(app)
    .post("/api/releases")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({ serviceId, ...releaseInput, target });
}

describe("release target validation", () => {
  it("accepts the exact internal demo target", async () => {
    const { app } = await makeApp();
    const { cookie, serviceId } = await setupUser(app);
    await createRelease(app, cookie, serviceId, releaseInput.target).expect(201);
  });

  it("accepts an explicitly allowlisted public HTTPS target without resolving DNS at save time", async () => {
    const { app } = await makeApp({ ALLOWED_PUBLIC_TARGET_BASE_URLS: "https://api.example.com" });
    const { cookie, serviceId } = await setupUser(app);
    const response = await createRelease(app, cookie, serviceId, {
      ...releaseInput.target,
      baseUrl: "https://api.example.com/service",
    }).expect(201);
    expect(response.body.data.release).not.toHaveProperty("address");
    expect(response.body.data.release).not.toHaveProperty("resolvedIp");
  });

  it("rejects an unlisted target before persistence", async () => {
    const { app, database } = await makeApp();
    const { cookie, serviceId } = await setupUser(app);
    const response = await createRelease(app, cookie, serviceId, {
      ...releaseInput.target,
      baseUrl: "https://evil.example.com/service",
    }).expect(422);
    expect(response.body.error.code).toBe("TARGET_NOT_ALLOWED");
    await expect(getReleaseModel(database.connection).countDocuments()).resolves.toBe(0);
  });

  it.each([
    "http://api.example.com/service",
    "https://api.example.com:444/service",
    "https://user:password@api.example.com/service",
    "https://api.example.com/service/../admin",
    "https://api.example.com/service%2Fhealth",
  ])("rejects unsafe public target %s", async (baseUrl) => {
    const { app, database } = await makeApp({
      ALLOWED_PUBLIC_TARGET_BASE_URLS: "https://api.example.com",
    });
    const { cookie, serviceId } = await setupUser(app);
    await createRelease(app, cookie, serviceId, { ...releaseInput.target, baseUrl }).expect(422);
    await expect(getReleaseModel(database.connection).countDocuments()).resolves.toBe(0);
  });

  it("rejects unsafe health and version paths before persistence", async () => {
    const { app, database } = await makeApp();
    const { cookie, serviceId } = await setupUser(app);
    await createRelease(app, cookie, serviceId, {
      ...releaseInput.target,
      healthPath: "/../admin",
    }).expect(422);
    await createRelease(app, cookie, serviceId, {
      ...releaseInput.target,
      versionPath: "/%2e%2e/admin",
    }).expect(422);
    await expect(getReleaseModel(database.connection).countDocuments()).resolves.toBe(0);
  });

  it("rejects an unsafe update while preserving the original target", async () => {
    const { app } = await makeApp();
    const { cookie, serviceId } = await setupUser(app);
    const created = await createRelease(app, cookie, serviceId, releaseInput.target).expect(201);
    const releaseId = created.body.data.release.id;

    await request(app)
      .patch(`/api/releases/${releaseId}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ target: { ...releaseInput.target, baseUrl: "https://evil.example.com" } })
      .expect(422);

    const current = await request(app)
      .get(`/api/releases/${releaseId}`)
      .set("Cookie", cookie)
      .expect(200);
    expect(current.body.data.release.target.baseUrl).toBe(releaseInput.target.baseUrl);
  });
});
