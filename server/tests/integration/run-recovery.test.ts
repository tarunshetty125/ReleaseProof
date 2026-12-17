import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectDatabase, type DatabaseManager } from "../../src/config/database.js";
import { getRunModel } from "../../src/modules/run/run.model.js";
import {
  createRunRepository,
  type FinalizeRunInput,
} from "../../src/modules/run/run.repository.js";
import type { RunRecord } from "../../src/modules/run/run.mapper.js";
import { silentLogger } from "../helpers/config.js";

const ownerId = "665000000000000000000001";
const releaseId = "665000000000000000000020";
const snapshot = {
  releaseId,
  serviceId: "665000000000000000000010",
  version: "1.4.0",
  environment: "staging" as const,
  target: {
    baseUrl: "http://backend:5000/internal/demo-targets/healthy",
    healthPath: "/health",
    expectedHealthStatus: 200,
    versionPath: "/version",
    versionField: "version",
  },
  requiredConfigKeys: ["APP_MODE"],
};

let mongo: MongoMemoryServer;
let database: DatabaseManager;
let repository: ReturnType<typeof createRunRepository>;

beforeEach(async () => {
  await getRunModel(database.connection).deleteMany({});
});

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  database = await connectDatabase({
    uri: mongo.getUri("releaseproof_recovery"),
    logger: silentLogger,
  });
  repository = createRunRepository(database.connection);
  await repository.ensureIndexes();
});

afterAll(async () => {
  await database.disconnect();
  await mongo.stop();
});

function finalization(run: RunRecord): FinalizeRunInput {
  if (run.lockToken === undefined) throw new Error("Expected a lock token.");
  return {
    ownerId,
    runId: run.id,
    lockToken: run.lockToken,
    verdict: "passed",
    checks: run.checks,
    summary: run.summary,
    completedAt: new Date(),
    durationMs: 1,
  };
}

describe("run recovery and fencing", () => {
  it("does not reclaim an unexpired run", async () => {
    const run = await repository.createRunning(
      ownerId,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151150",
      snapshot,
    );
    await expect(repository.reclaimExpired(ownerId, run.id, new Date())).resolves.toBeNull();
    const current = await repository.findById(ownerId, run.id);
    expect(current?.status).toBe("running");
  });

  it("atomically reclaims only expired runs and fences the old executor", async () => {
    const run = await repository.createRunning(
      ownerId,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151151",
      snapshot,
    );
    await getRunModel(database.connection).updateOne(
      { _id: run.id },
      { $set: { leaseExpiresAt: new Date(Date.now() - 1000) } },
    );

    const [first, second] = await Promise.all([
      repository.reclaimExpired(ownerId, run.id, new Date()),
      repository.reclaimExpired(ownerId, run.id, new Date()),
    ]);
    expect([first?.status, second?.status].filter((status) => status === "completed")).toHaveLength(
      1,
    );
    expect([first, second].filter((result) => result === null)).toHaveLength(1);
    expect([first, second].find((result) => result !== null)?.verdict).toBe("error");
    await expect(repository.finalizeRunning(finalization(run))).resolves.toBeNull();
  });

  it("reconciles expired and unexpired previous-process runs without modifying completed runs", async () => {
    const expired = await repository.createRunning(
      ownerId,
      "665000000000000000000021",
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151152",
      { ...snapshot, releaseId: "665000000000000000000021" },
      new Date(Date.now() - 60_000),
    );
    const unexpired = await repository.createRunning(
      ownerId,
      "665000000000000000000022",
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151153",
      { ...snapshot, releaseId: "665000000000000000000022" },
    );
    const completed = await repository.createRunning(
      ownerId,
      releaseId,
      "e6f1c0e5-2c0b-4c3a-8ba4-a853eb151154",
      snapshot,
    );
    await repository.finalizeRunning(finalization(completed));
    await getRunModel(database.connection).updateOne(
      { _id: expired.id },
      { $set: { leaseExpiresAt: new Date(Date.now() - 1000) } },
    );

    const recovered = await repository.recoverInterruptedAtStartup();
    expect(recovered).toBe(2);
    expect((await repository.findById(ownerId, expired.id))?.verdict).toBe("error");
    expect((await repository.findById(ownerId, unexpired.id))?.verdict).toBe("error");
    expect((await repository.findById(ownerId, completed.id))?.verdict).toBe("passed");
  });

  it("creates unique idempotency and partial active-run indexes", async () => {
    const indexes = await getRunModel(database.connection).listIndexes();
    expect(
      indexes.some(
        (index) =>
          index.key.release === 1 && index.key.idempotencyKey === 1 && index.unique === true,
      ),
    ).toBe(true);
    expect(
      indexes.some(
        (index) =>
          index.key.release === 1 &&
          index.key.status === 1 &&
          index.unique === true &&
          index.partialFilterExpression?.status === "running",
      ),
    ).toBe(true);
  });
});
