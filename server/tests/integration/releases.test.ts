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

async function makeApp() {
  sequence += 1;
  const result = await createResourceTestApplication(
    mongo.getUri(`releaseproof_releases_${sequence}`),
  );
  databases.push(result.database);
  return result;
}

async function createService(
  app: Parameters<typeof request>[0],
  cookie: string,
  name = "Billing API",
) {
  const response = await request(app)
    .post("/api/services")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({ name })
    .expect(201);
  return response.body.data.service.id as string;
}

function createRelease(
  app: Parameters<typeof request>[0],
  cookie: string,
  serviceId: string,
  overrides: Record<string, unknown> = {},
) {
  return request(app)
    .post("/api/releases")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({ serviceId, ...releaseInput, ...overrides });
}

describe("release APIs", () => {
  it("creates a release for an owned service with truthful no-run fields", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const serviceId = await createService(app, cookie);
    const response = await createRelease(app, cookie, serviceId).expect(201);
    expect(response.body.data.release).toMatchObject({
      service: { id: serviceId, name: "Billing API" },
      version: "1.4.0",
      environment: "staging",
      verificationStatus: "unverified",
      latestRun: null,
    });
    expect(response.body.data.release.owner).toBeUndefined();
    expect(response.body.data.release.lockToken).toBeUndefined();
  });

  it("rejects a service belonging to another user", async () => {
    const { app } = await makeApp();
    const userA = await registerResourceUser(app, "a@releaseproof.local");
    const userB = await registerResourceUser(app, "b@releaseproof.local");
    const otherService = await createService(app, userB.cookie, "Private Service");
    const response = await createRelease(app, userA.cookie, otherService).expect(404);
    expect(response.body.error.code).toBe("SERVICE_NOT_FOUND");
  });

  it("requires authentication", async () => {
    const { app } = await makeApp();
    await request(app).get("/api/releases").expect(401);
    await request(app).post("/api/releases").set("Origin", testOrigin).send({}).expect(401);
    await request(app).get("/api/releases/665000000000000000000001").expect(401);
  });

  it("lists only owned releases with filters, stable sorting, and pagination", async () => {
    const { app } = await makeApp();
    const userA = await registerResourceUser(app, "a@releaseproof.local");
    const userB = await registerResourceUser(app, "b@releaseproof.local");
    const serviceA = await createService(app, userA.cookie);
    const serviceB = await createService(app, userB.cookie, "Other Service");
    await createRelease(app, userA.cookie, serviceA, { version: "1.2.0" }).expect(201);
    await createRelease(app, userA.cookie, serviceA, { version: "1.0.0" }).expect(201);
    await createRelease(app, userA.cookie, serviceA, {
      version: "1.1.0",
      environment: "production",
    }).expect(201);
    await createRelease(app, userB.cookie, serviceB, { version: "9.9.9" }).expect(201);

    const first = await request(app)
      .get("/api/releases?sort=version&limit=2&page=1")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(first.body.data.map((release: { version: string }) => release.version)).toEqual([
      "1.0.0",
      "1.1.0",
    ]);
    expect(first.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
      hasNext: true,
      hasPrevious: false,
    });

    const second = await request(app)
      .get("/api/releases?sort=version&limit=2&page=2")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(second.body.data.map((release: { version: string }) => release.version)).toEqual([
      "1.2.0",
    ]);
    expect(second.body.meta.hasPrevious).toBe(true);

    const production = await request(app)
      .get("/api/releases?environment=production")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(production.body.data).toHaveLength(1);
    const search = await request(app)
      .get("/api/releases?search=1.1")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(search.body.data).toHaveLength(1);
    const passed = await request(app)
      .get("/api/releases?verificationStatus=passed")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(passed.body.data).toEqual([]);
    expect(passed.body.meta.total).toBe(0);
  });

  it("reads and updates an owned release without changing no-run evidence", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const serviceId = await createService(app, cookie);
    const created = await createRelease(app, cookie, serviceId).expect(201);
    const releaseId = created.body.data.release.id;
    await request(app).get(`/api/releases/${releaseId}`).set("Cookie", cookie).expect(200);

    const updated = await request(app)
      .patch(`/api/releases/${releaseId}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ version: "1.5.0", target: { ...releaseInput.target, expectedHealthStatus: 204 } })
      .expect(200);
    expect(updated.body.data.release.version).toBe("1.5.0");
    expect(updated.body.data.release.target.expectedHealthStatus).toBe(204);
    expect(updated.body.data.release.verificationStatus).toBe("unverified");
    expect(updated.body.data.release.latestRun).toBeNull();
  });

  it("enforces duplicate release identity and duplicate races", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const serviceId = await createService(app, cookie);
    await createRelease(app, cookie, serviceId).expect(201);
    await createRelease(app, cookie, serviceId).expect(409);
    await createRelease(app, cookie, serviceId, { environment: "production" }).expect(201);

    const responses = await Promise.all([
      createRelease(app, cookie, serviceId, { version: "2.0.0" }),
      createRelease(app, cookie, serviceId, { version: "2.0.0" }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it("returns 404 for missing or unowned releases and 400 for malformed IDs", async () => {
    const { app } = await makeApp();
    const userA = await registerResourceUser(app, "a@releaseproof.local");
    const userB = await registerResourceUser(app, "b@releaseproof.local");
    const serviceId = await createService(app, userA.cookie);
    const created = await createRelease(app, userA.cookie, serviceId).expect(201);
    const releaseId = created.body.data.release.id;

    const unowned = await request(app)
      .get(`/api/releases/${releaseId}`)
      .set("Cookie", userB.cookie)
      .expect(404);
    expect(unowned.body.error.code).toBe("RELEASE_NOT_FOUND");
    await request(app)
      .patch(`/api/releases/${releaseId}`)
      .set("Origin", testOrigin)
      .set("Cookie", userB.cookie)
      .send({ version: "9.0.0" })
      .expect(404);
    await request(app)
      .get("/api/releases/665000000000000000000099")
      .set("Cookie", userA.cookie)
      .expect(404);
    const invalid = await request(app)
      .get("/api/releases/not-an-id")
      .set("Cookie", userA.cookie)
      .expect(400);
    expect(invalid.body.error.code).toBe("INVALID_RESOURCE_ID");
  });

  it("rejects unknown, invalid, and unsafe input", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const serviceId = await createService(app, cookie);
    await createRelease(app, cookie, serviceId, { owner: "other-user" }).expect(422);
    await createRelease(app, cookie, serviceId, { environment: "qa" }).expect(422);
    await createRelease(app, cookie, serviceId, { requiredConfigKeys: ["API_KEY"] }).expect(422);
    await createRelease(app, cookie, serviceId, {
      target: { ...releaseInput.target, expectedHealthStatus: 500 },
    }).expect(422);

    const created = await createRelease(app, cookie, serviceId).expect(201);
    const releaseId = created.body.data.release.id;
    await request(app)
      .patch(`/api/releases/${releaseId}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({})
      .expect(422);
    await request(app)
      .patch(`/api/releases/${releaseId}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ serviceId })
      .expect(422);
  });

  it("rejects a duplicate release identity during update", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const serviceId = await createService(app, cookie);
    await createRelease(app, cookie, serviceId, { version: "1.0.0" }).expect(201);
    const second = await createRelease(app, cookie, serviceId, { version: "2.0.0" }).expect(201);

    await request(app)
      .patch(`/api/releases/${second.body.data.release.id}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ version: "1.0.0" })
      .expect(409);
  });

  it("creates all required indexes", async () => {
    const { database } = await makeApp();
    const indexes = await getReleaseModel(database.connection).listIndexes();
    expect(
      indexes.some(
        (index) =>
          index.key.owner === 1 &&
          index.key.service === 1 &&
          index.key.environment === 1 &&
          index.key.version === 1 &&
          index.unique === true,
      ),
    ).toBe(true);
    expect(indexes.some((index) => index.key.owner === 1 && index.key.createdAt === -1)).toBe(true);
    expect(
      indexes.some(
        (index) => index.key.owner === 1 && index.key.service === 1 && index.key.createdAt === -1,
      ),
    ).toBe(true);
  });
});
