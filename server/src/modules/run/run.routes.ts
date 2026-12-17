import { Router } from "express";
import type { Connection } from "mongoose";

import type { AppConfig } from "../../config/env.js";
import { createAuthenticate } from "../../middleware/authenticate.js";
import { createSessionService } from "../auth/auth.jwt.js";
import { createReleaseRepository } from "../release/release.repository.js";
import { createTargetPolicy } from "../target/target.policy.js";
import { createRunController } from "./run.controller.js";
import { createRunRepository } from "./run.repository.js";
import { createRunService } from "./run.service.js";

export interface RunModule {
  router: Router;
  recoverInterruptedRuns(): Promise<number>;
  ensureIndexes(): Promise<void>;
}

export function createRunModule(config: AppConfig, connection: Connection): RunModule {
  const runs = createRunRepository(connection);
  const releases = createReleaseRepository(connection);
  const controller = createRunController(
    createRunService(runs, releases, createTargetPolicy(config)),
  );
  const authenticate = createAuthenticate(createSessionService(config));
  const router = Router();
  router.post("/releases/:releaseId/runs", authenticate, controller.create);
  router.get("/runs/:runId", authenticate, controller.get);

  return {
    router,
    recoverInterruptedRuns: () => runs.recoverInterruptedAtStartup(),
    ensureIndexes: () => runs.ensureIndexes(),
  };
}
