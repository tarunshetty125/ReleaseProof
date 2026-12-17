import { Router } from "express";
import type { Connection } from "mongoose";

import type { AppConfig } from "../../config/env.js";
import { createAuthenticate } from "../../middleware/authenticate.js";
import { createSessionService } from "../auth/auth.jwt.js";
import { createTargetPolicy } from "../target/target.policy.js";
import { createServiceRepository } from "../service/service.repository.js";
import { createReleaseController } from "./release.controller.js";
import { createReleaseRepository } from "./release.repository.js";
import { createReleaseManagementService } from "./release.service.js";

export interface ReleaseModule {
  router: Router;
  ensureIndexes(): Promise<void>;
}

export function createReleaseModule(config: AppConfig, connection: Connection): ReleaseModule {
  const releases = createReleaseRepository(connection);
  const services = createServiceRepository(connection);
  const controller = createReleaseController(
    createReleaseManagementService(releases, services, createTargetPolicy(config)),
  );
  const router = Router();
  router.use(createAuthenticate(createSessionService(config)));
  router.get("/", controller.list);
  router.post("/", controller.create);
  router.get("/:releaseId", controller.get);
  router.patch("/:releaseId", controller.update);

  return { router, ensureIndexes: () => releases.ensureIndexes() };
}
