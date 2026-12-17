import type { Express } from "express";
import type { Logger } from "pino";

import { createApp } from "../../src/app.js";
import { connectDatabase, type DatabaseManager } from "../../src/config/database.js";
import type { AppConfig } from "../../src/config/env.js";
import { createAuthModule } from "../../src/modules/auth/auth.routes.js";
import { createTestConfig, fixedNow, silentLogger } from "./config.js";

export const testOrigin = "http://localhost:5173";
export const validRegistration = {
  name: "Demo User",
  email: "demo@releaseproof.local",
  password: "StrongDemoPass123",
};

export interface AuthTestApplication {
  app: Express;
  config: AppConfig;
  database: DatabaseManager;
}

export async function createAuthTestApplication(
  uri: string,
  overrides: NodeJS.ProcessEnv = {},
  logger: Logger = silentLogger,
): Promise<AuthTestApplication> {
  const config = createTestConfig(overrides);
  const database = await connectDatabase({ uri, logger });
  const auth = createAuthModule(config, database.connection);
  await auth.ensureIndexes();
  const app = createApp({ config, database, logger, auth, now: fixedNow });
  return { app, config, database };
}
