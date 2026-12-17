import type { Server } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import type { Express } from "express";
import type { Connection } from "mongoose";
import type { Logger } from "pino";

import { createApp } from "./app.js";
import { connectDatabase, type DatabaseManager } from "./config/database.js";
import { loadEnvironment, loadLocalEnvironmentFile, type AppConfig } from "./config/env.js";
import { createLogger } from "./config/logger.js";
import { createAuthModule, type AuthModule } from "./modules/auth/auth.routes.js";
import { createServiceModule, type ServiceModule } from "./modules/service/service.routes.js";
import { createReleaseModule, type ReleaseModule } from "./modules/release/release.routes.js";
import { createRunModule, type RunModule } from "./modules/run/run.routes.js";

export interface RunningServer {
  readonly app: Express;
  readonly server: Server;
  readonly database: DatabaseManager;
  readonly port: number;
  close(): Promise<void>;
}

interface StartServerOptions {
  config?: AppConfig;
  logger?: Logger;
  databaseFactory?: (uri: string, logger: Logger) => Promise<DatabaseManager>;
  port?: number;
  installSignalHandlers?: boolean;
  authModuleFactory?: (config: AppConfig, connection: Connection) => AuthModule;
  serviceModuleFactory?: (config: AppConfig, connection: Connection) => ServiceModule;
  releaseModuleFactory?: (config: AppConfig, connection: Connection) => ReleaseModule;
  runModuleFactory?: (config: AppConfig, connection: Connection) => RunModule;
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}

async function closeHttpServer(server: Server): Promise<void> {
  await new Promise<void>((resolveClose, rejectClose) => {
    server.close((error) => {
      if (error) rejectClose(error);
      else resolveClose();
    });
    server.closeIdleConnections();
  });
}

export async function startServer(options: StartServerOptions = {}): Promise<RunningServer> {
  const config = options.config ?? loadEnvironment();
  const logger = options.logger ?? createLogger(config.LOG_LEVEL);
  const databaseFactory =
    options.databaseFactory ??
    ((uri: string, log: Logger) => connectDatabase({ uri, logger: log }));

  const database = await databaseFactory(config.MONGODB_URI, logger);
  const authModuleFactory = options.authModuleFactory ?? createAuthModule;
  const serviceModuleFactory = options.serviceModuleFactory ?? createServiceModule;
  const releaseModuleFactory = options.releaseModuleFactory ?? createReleaseModule;
  const runModuleFactory = options.runModuleFactory ?? createRunModule;
  let authModule: AuthModule;
  let serviceModule: ServiceModule;
  let releaseModule: ReleaseModule;
  let runModule: RunModule;

  try {
    authModule = authModuleFactory(config, database.connection);
    await authModule.ensureIndexes();
    serviceModule = serviceModuleFactory(config, database.connection);
    await serviceModule.ensureIndexes();
    releaseModule = releaseModuleFactory(config, database.connection);
    await releaseModule.ensureIndexes();
    runModule = runModuleFactory(config, database.connection);
    await runModule.recoverInterruptedRuns();
    await runModule.ensureIndexes();
  } catch (error) {
    await database.disconnect();
    throw error;
  }

  const app = createApp({
    config,
    database,
    logger,
    auth: authModule,
    services: serviceModule,
    releases: releaseModule,
    runs: runModule,
  });
  const server = app.listen(options.port ?? config.PORT);

  try {
    await new Promise<void>((resolveListen, rejectListen) => {
      if (server.listening) {
        resolveListen();
        return;
      }
      server.once("listening", resolveListen);
      server.once("error", rejectListen);
    });
  } catch (error) {
    if (server.listening) await closeHttpServer(server).catch(() => undefined);
    await database.disconnect();
    throw error;
  }

  const address = server.address();
  if (address === null || typeof address === "string") {
    await closeHttpServer(server);
    await database.disconnect();
    throw new Error("Unable to determine the HTTP listener address.");
  }

  let closePromise: Promise<void> | undefined;
  let removeSignalHandlers: () => void = () => undefined;

  const close = (): Promise<void> => {
    closePromise ??= (async () => {
      removeSignalHandlers();
      try {
        await closeHttpServer(server);
      } finally {
        await database.disconnect();
      }
    })();
    return closePromise;
  };

  if (options.installSignalHandlers ?? true) {
    const onShutdown = () => {
      void close().catch((error: unknown) => {
        logger.error({ event: "shutdown_failed", errorName: errorName(error) });
        process.exitCode = 1;
      });
    };

    process.once("SIGTERM", onShutdown);
    process.once("SIGINT", onShutdown);
    removeSignalHandlers = () => {
      process.removeListener("SIGTERM", onShutdown);
      process.removeListener("SIGINT", onShutdown);
    };
  }

  return { app, server, database, port: address.port, close };
}

const entryPath = process.argv[1];
const isMainModule =
  entryPath !== undefined && resolve(entryPath) === fileURLToPath(import.meta.url);

if (isMainModule) {
  loadLocalEnvironmentFile();
  void startServer().catch((error: unknown) => {
    createLogger("info").error({
      event: "startup_failed",
      errorName: errorName(error),
    });
    process.exitCode = 1;
  });
}
