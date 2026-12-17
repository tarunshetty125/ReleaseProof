import type { Express } from "express";
import request from "supertest";

import { createApp } from "../../src/app.js";
import { connectDatabase, type DatabaseManager } from "../../src/config/database.js";
import type { AppConfig } from "../../src/config/env.js";
import { createAuthModule } from "../../src/modules/auth/auth.routes.js";
import { createReleaseModule } from "../../src/modules/release/release.routes.js";
import { createRunModule } from "../../src/modules/run/run.routes.js";
import { createServiceModule } from "../../src/modules/service/service.routes.js";
import { createTestConfig, fixedNow, silentLogger } from "./config.js";
import { testOrigin, validRegistration } from "./auth.js";

export interface ResourceTestApplication {
  app: Express;
  config: AppConfig;
  database: DatabaseManager;
}

export async function createResourceTestApplication(
  uri: string,
  overrides: NodeJS.ProcessEnv = {},
): Promise<ResourceTestApplication> {
  const config = createTestConfig({ DEMO_TARGETS_ENABLED: "true", ...overrides });
  const database = await connectDatabase({ uri, logger: silentLogger });
  const auth = createAuthModule(config, database.connection);
  const services = createServiceModule(config, database.connection);
  const releases = createReleaseModule(config, database.connection);
  const runs = createRunModule(config, database.connection);
  await auth.ensureIndexes();
  await services.ensureIndexes();
  await releases.ensureIndexes();
  await runs.recoverInterruptedRuns();
  await runs.ensureIndexes();
  const app = createApp({
    config,
    database,
    logger: silentLogger,
    auth,
    services,
    releases,
    runs,
    now: fixedNow,
  });
  return { app, config, database };
}

export async function registerResourceUser(app: Express, email = validRegistration.email) {
  const response = await request(app)
    .post("/api/auth/register")
    .set("Origin", testOrigin)
    .send({ ...validRegistration, email })
    .expect(201);
  const cookie = response.headers["set-cookie"]?.[0]?.split(";")[0];
  if (cookie === undefined) throw new Error("Expected registration session cookie.");
  return { cookie, user: response.body.data.user as { id: string; email: string; name: string } };
}

export const releaseInput = {
  version: "1.4.0",
  environment: "staging",
  target: {
    baseUrl: "http://backend:5000/internal/demo-targets/healthy",
    healthPath: "/health",
    expectedHealthStatus: 200,
    versionPath: "/version",
    versionField: "version",
  },
  requiredConfigKeys: ["APP_MODE", "REGION", "MAX_CONNECTIONS"],
};
