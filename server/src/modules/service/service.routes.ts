import { Router } from "express";
import type { Connection } from "mongoose";

import type { AppConfig } from "../../config/env.js";
import { createAuthenticate } from "../../middleware/authenticate.js";
import { createSessionService } from "../auth/auth.jwt.js";
import { createServiceController } from "./service.controller.js";
import { createServiceRepository } from "./service.repository.js";
import { createServiceManagementService } from "./service.service.js";

export interface ServiceModule {
  router: Router;
  ensureIndexes(): Promise<void>;
}

export function createServiceModule(config: AppConfig, connection: Connection): ServiceModule {
  const repository = createServiceRepository(connection);
  const controller = createServiceController(createServiceManagementService(repository));
  const router = Router();
  router.use(createAuthenticate(createSessionService(config)));
  router.get("/", controller.list);
  router.post("/", controller.create);
  router.get("/:serviceId", controller.get);
  router.patch("/:serviceId", controller.update);

  return { router, ensureIndexes: () => repository.ensureIndexes() };
}
