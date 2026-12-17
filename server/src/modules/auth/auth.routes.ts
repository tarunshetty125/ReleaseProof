import { Router } from "express";
import type { Connection } from "mongoose";

import type { AppConfig } from "../../config/env.js";
import { createAuthenticate } from "../../middleware/authenticate.js";
import { createAuthenticationRateLimiter } from "../../middleware/rateLimits.js";
import { createUserRepository } from "../user/user.repository.js";
import { createAuthController } from "./auth.controller.js";
import { createSessionService } from "./auth.jwt.js";
import { createAuthService } from "./auth.service.js";

export interface AuthModule {
  router: Router;
  ensureIndexes(): Promise<void>;
}

export function createAuthModule(config: AppConfig, connection: Connection): AuthModule {
  const repository = createUserRepository(connection);
  const sessions = createSessionService(config);
  const service = createAuthService(repository, sessions);
  const controller = createAuthController(service, repository, config);
  const router = Router();

  router.post(
    "/register",
    createAuthenticationRateLimiter({
      windowMs: config.AUTH_REGISTER_RATE_LIMIT_WINDOW_MS,
      max: config.AUTH_REGISTER_RATE_LIMIT_MAX,
    }),
    controller.register,
  );
  router.post(
    "/login",
    createAuthenticationRateLimiter({
      windowMs: config.AUTH_LOGIN_RATE_LIMIT_WINDOW_MS,
      max: config.AUTH_LOGIN_RATE_LIMIT_MAX,
    }),
    controller.login,
  );
  router.post("/logout", controller.logout);
  router.get("/me", createAuthenticate(sessions), controller.me);

  return {
    router,
    ensureIndexes: () => repository.ensureIndexes(),
  };
}
