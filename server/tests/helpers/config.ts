import { loadEnvironment, type AppConfig } from "../../src/config/env.js";
import { createLogger } from "../../src/config/logger.js";

export function createTestConfig(overrides: NodeJS.ProcessEnv = {}): AppConfig {
  return loadEnvironment({
    NODE_ENV: "test",
    MONGODB_URI: "mongodb://127.0.0.1:27017/releaseproof_test",
    APP_ORIGIN: "http://localhost:5173",
    JWT_SECRET: "releaseproof-test-secret-with-at-least-32-bytes",
    DEMO_TARGETS_ENABLED: "false",
    TRUST_PROXY_HOPS: "0",
    LOG_LEVEL: "fatal",
    ...overrides,
  });
}

export const silentLogger = createLogger("fatal", false);
export const fixedNow = () => new Date("2026-12-17T08:30:00.000Z");
