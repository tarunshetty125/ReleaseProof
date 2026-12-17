import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { connectDatabase, type DatabaseManager } from "../../src/config/database.js";
import { silentLogger } from "../helpers/config.js";

let mongo: MongoMemoryServer;
let database: DatabaseManager;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
});

afterAll(async () => {
  if (database) await database.disconnect();
  if (mongo) await mongo.stop();
});

describe("MongoDB lifecycle", () => {
  it("connects, reports state, pings, and disconnects idempotently", async () => {
    database = await connectDatabase({
      uri: mongo.getUri("releaseproof_test"),
      logger: silentLogger,
    });
    expect(database.state()).toBe("connected");
    await expect(database.ping()).resolves.toBe(true);

    await database.disconnect();
    await database.disconnect();
    expect(database.state()).toBe("disconnected");
    await expect(database.ping()).resolves.toBe(false);
  }, 30_000);

  it("fails safely when MongoDB is unavailable", async () => {
    await expect(
      connectDatabase({
        uri: "mongodb://127.0.0.1:1/releaseproof_test",
        logger: silentLogger,
        serverSelectionTimeoutMS: 100,
      }),
    ).rejects.toThrow();
  });
});
