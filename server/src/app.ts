import cookieParser from "cookie-parser";
import express, { type Express, type Router } from "express";
import helmet from "helmet";
import type { Logger } from "pino";

import type { DatabaseHealth } from "./config/database.js";
import type { AppConfig } from "./config/env.js";
import { createLogger } from "./config/logger.js";
import { createErrorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { createRequestContext } from "./middleware/requestContext.js";
import { requireOrigin } from "./middleware/requireOrigin.js";
import { createHealthRouter } from "./modules/health/health.routes.js";
import { createInternalDemoRouter } from "./modules/demo/demo.routes.js";

export interface AppDependencies {
  config: AppConfig;
  database: DatabaseHealth;
  logger?: Logger;
  now?: () => Date;
  auth?: { router: Router };
  services?: { router: Router };
  releases?: { router: Router };
  runs?: { router: Router };
}

export function createApp(dependencies: AppDependencies): Express {
  const logger = dependencies.logger ?? createLogger(dependencies.config.LOG_LEVEL);
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", dependencies.config.TRUST_PROXY_HOPS);
  app.use(helmet());
  app.use(createRequestContext(logger));
  app.use(requireOrigin(dependencies.config.APP_ORIGIN));
  app.use(express.json({ limit: "32kb", type: "application/json" }));
  app.use(cookieParser());

  if (dependencies.auth !== undefined) app.use("/api/auth", dependencies.auth.router);
  if (dependencies.services !== undefined) app.use("/api/services", dependencies.services.router);
  if (dependencies.releases !== undefined) app.use("/api/releases", dependencies.releases.router);
  if (dependencies.runs !== undefined) app.use("/api", dependencies.runs.router);
  if (dependencies.config.DEMO_TARGETS_ENABLED) {
    app.use("/internal/demo-targets", createInternalDemoRouter());
  }
  app.use("/api/health", createHealthRouter(dependencies.database, dependencies.now));
  app.use(notFound);
  app.use(createErrorHandler(logger));

  return app;
}
