import { Router } from "express";
import { createConnection } from "mongoose";
import { describe, expect, it, vi } from "vitest";

import type { DatabaseManager } from "../../src/config/database.js";
import { startServer } from "../../src/server.js";
import { createTestConfig, silentLogger } from "../helpers/config.js";

const emptyAuthModule = () => ({ router: Router(), ensureIndexes: async () => undefined });
const emptyRunModule = () => ({
  router: Router(),
  recoverInterruptedRuns: async () => 0,
  ensureIndexes: async () => undefined,
});

function fakeDatabase(disconnect = vi.fn(async () => undefined)): DatabaseManager {
  return {
    connection: createConnection(),
    state: () => "connected",
    ping: async () => true,
    disconnect,
  };
}

describe("process lifecycle", () => {
  it("starts after the database is ready and closes HTTP and MongoDB once", async () => {
    const disconnect = vi.fn(async () => undefined);
    const database = fakeDatabase(disconnect);
    const running = await startServer({
      config: createTestConfig(),
      logger: silentLogger,
      databaseFactory: async () => database,
      port: 0,
      installSignalHandlers: false,
      authModuleFactory: emptyAuthModule,
      serviceModuleFactory: emptyAuthModule,
      releaseModuleFactory: emptyAuthModule,
      runModuleFactory: emptyRunModule,
    });

    const response = await fetch(`http://127.0.0.1:${running.port}/api/health`);
    expect(response.status).toBe(200);

    await running.close();
    await running.close();
    expect(disconnect).toHaveBeenCalledTimes(1);
    await expect(fetch(`http://127.0.0.1:${running.port}/api/health`)).rejects.toThrow();
  });

  it("does not open a listener when database startup fails", async () => {
    const factory = vi.fn(async () => {
      throw new Error("controlled database startup failure");
    });

    await expect(
      startServer({
        config: createTestConfig(),
        logger: silentLogger,
        databaseFactory: factory,
        port: 0,
        installSignalHandlers: false,
      }),
    ).rejects.toThrow("controlled database startup failure");
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it("initializes user, service, and release indexes before accepting traffic", async () => {
    const events: string[] = [];
    const moduleFactory = (name: string) => () => ({
      router: Router(),
      ensureIndexes: async () => {
        events.push(name);
      },
    });
    const running = await startServer({
      config: createTestConfig(),
      logger: silentLogger,
      databaseFactory: async () => fakeDatabase(),
      port: 0,
      installSignalHandlers: false,
      authModuleFactory: moduleFactory("user"),
      serviceModuleFactory: moduleFactory("service"),
      releaseModuleFactory: moduleFactory("release"),
      runModuleFactory: () => ({
        router: Router(),
        recoverInterruptedRuns: async () => {
          events.push("run-recovery");
          return 0;
        },
        ensureIndexes: async () => {
          events.push("run-index");
        },
      }),
    });

    expect(events).toEqual(["user", "service", "release", "run-recovery", "run-index"]);
    await running.close();
  });

  it("prevents startup and disconnects when index initialization fails", async () => {
    const disconnect = vi.fn(async () => undefined);
    const releaseFactory = vi.fn(() => ({
      router: Router(),
      ensureIndexes: async () => undefined,
    }));

    await expect(
      startServer({
        config: createTestConfig(),
        logger: silentLogger,
        databaseFactory: async () => fakeDatabase(disconnect),
        port: 0,
        installSignalHandlers: false,
        authModuleFactory: emptyAuthModule,
        serviceModuleFactory: () => ({
          router: Router(),
          ensureIndexes: async () => {
            throw new Error("controlled unique-index conflict");
          },
        }),
        releaseModuleFactory: releaseFactory,
      }),
    ).rejects.toThrow("controlled unique-index conflict");
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(releaseFactory).not.toHaveBeenCalled();
  });
});
