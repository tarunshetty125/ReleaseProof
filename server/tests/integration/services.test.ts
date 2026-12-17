import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import type { DatabaseManager } from "../../src/config/database.js";
import { getServiceModel } from "../../src/modules/service/service.model.js";
import { createResourceTestApplication, registerResourceUser } from "../helpers/resources.js";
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
    mongo.getUri(`releaseproof_services_${sequence}`),
  );
  databases.push(result.database);
  return result;
}

function createService(
  app: Parameters<typeof request>[0],
  cookie: string,
  name: string,
  description?: string,
) {
  return request(app)
    .post("/api/services")
    .set("Origin", testOrigin)
    .set("Cookie", cookie)
    .send({ name, ...(description === undefined ? {} : { description }) });
}

describe("service APIs", () => {
  it("creates an owned service without exposing persistence fields", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const response = await createService(app, cookie, "Billing API", "Billing service").expect(201);
    expect(response.body.data.service).toMatchObject({
      name: "Billing API",
      description: "Billing service",
    });
    expect(response.body.data.service.owner).toBeUndefined();
    expect(response.body.data.service.nameKey).toBeUndefined();
  });

  it("requires authentication for every service endpoint", async () => {
    const { app } = await makeApp();
    await request(app).get("/api/services").expect(401);
    await request(app)
      .post("/api/services")
      .set("Origin", testOrigin)
      .send({ name: "Service" })
      .expect(401);
    await request(app).get("/api/services/665000000000000000000001").expect(401);
    await request(app)
      .patch("/api/services/665000000000000000000001")
      .set("Origin", testOrigin)
      .send({ name: "New" })
      .expect(401);
  });

  it("lists only owned services with deterministic sorting, search, and pagination", async () => {
    const { app } = await makeApp();
    const userA = await registerResourceUser(app, "a@releaseproof.local");
    const userB = await registerResourceUser(app, "b@releaseproof.local");
    await createService(app, userA.cookie, "Zeta").expect(201);
    await createService(app, userA.cookie, "Alpha").expect(201);
    await createService(app, userA.cookie, "Middle").expect(201);
    await createService(app, userB.cookie, "Other User Service").expect(201);

    const first = await request(app)
      .get("/api/services?sort=name&limit=2&page=1")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(first.body.data.map((service: { name: string }) => service.name)).toEqual([
      "Alpha",
      "Middle",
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
      .get("/api/services?sort=name&limit=2&page=2")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(second.body.data.map((service: { name: string }) => service.name)).toEqual(["Zeta"]);
    expect(second.body.meta.hasPrevious).toBe(true);

    const search = await request(app)
      .get("/api/services?search=alpha")
      .set("Cookie", userA.cookie)
      .expect(200);
    expect(search.body.data).toHaveLength(1);
    expect(search.body.data[0].name).toBe("Alpha");
  });

  it("reads and updates an owned service", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    const created = await createService(app, cookie, "Billing API").expect(201);
    const id = created.body.data.service.id;
    await request(app).get(`/api/services/${id}`).set("Cookie", cookie).expect(200);

    const updated = await request(app)
      .patch(`/api/services/${id}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ name: "Payments API", description: "Updated" })
      .expect(200);
    expect(updated.body.data.service.name).toBe("Payments API");
    expect(updated.body.data.service.description).toBe("Updated");
  });

  it("enforces normalized duplicate names per owner and duplicate races", async () => {
    const { app } = await makeApp();
    const userA = await registerResourceUser(app, "a@releaseproof.local");
    const userB = await registerResourceUser(app, "b@releaseproof.local");
    await createService(app, userA.cookie, "Billing API").expect(201);
    await createService(app, userA.cookie, "  billing api  ").expect(409);
    await createService(app, userB.cookie, "billing api").expect(201);

    const races = await Promise.all([
      createService(app, userA.cookie, "Race Service"),
      createService(app, userA.cookie, "race service"),
    ]);
    expect(races.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it("returns 404 for missing or unowned services and 400 for malformed IDs", async () => {
    const { app } = await makeApp();
    const userA = await registerResourceUser(app, "a@releaseproof.local");
    const userB = await registerResourceUser(app, "b@releaseproof.local");
    const created = await createService(app, userA.cookie, "Private Service").expect(201);
    const id = created.body.data.service.id;

    const unowned = await request(app)
      .get(`/api/services/${id}`)
      .set("Cookie", userB.cookie)
      .expect(404);
    expect(unowned.body.error.code).toBe("SERVICE_NOT_FOUND");
    await request(app)
      .patch(`/api/services/${id}`)
      .set("Origin", testOrigin)
      .set("Cookie", userB.cookie)
      .send({ name: "Stolen" })
      .expect(404);
    await request(app)
      .get("/api/services/665000000000000000000099")
      .set("Cookie", userA.cookie)
      .expect(404);
    const invalid = await request(app)
      .get("/api/services/not-an-id")
      .set("Cookie", userA.cookie)
      .expect(400);
    expect(invalid.body.error.code).toBe("INVALID_RESOURCE_ID");
  });

  it("rejects unknown fields and invalid pagination", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    await request(app)
      .post("/api/services")
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ name: "Service", owner: "other-user" })
      .expect(422);
    await request(app).get("/api/services?limit=51").set("Cookie", cookie).expect(422);
    await request(app).get("/api/services?page=0").set("Cookie", cookie).expect(422);
    await request(app).get("/api/services?sort=owner").set("Cookie", cookie).expect(422);
    await request(app).get("/api/services?unknown=true").set("Cookie", cookie).expect(422);
  });

  it("rejects a duplicate normalized name during update", async () => {
    const { app } = await makeApp();
    const { cookie } = await registerResourceUser(app);
    await createService(app, cookie, "Billing API").expect(201);
    const second = await createService(app, cookie, "Payments API").expect(201);

    await request(app)
      .patch(`/api/services/${second.body.data.service.id}`)
      .set("Origin", testOrigin)
      .set("Cookie", cookie)
      .send({ name: "billing api" })
      .expect(409);
  });

  it("creates all required indexes", async () => {
    const { database } = await makeApp();
    const indexes = await getServiceModel(database.connection).listIndexes();
    expect(
      indexes.some(
        (index) => index.key.owner === 1 && index.key.nameKey === 1 && index.unique === true,
      ),
    ).toBe(true);
    expect(indexes.some((index) => index.key.owner === 1 && index.key.createdAt === -1)).toBe(true);
  });
});
