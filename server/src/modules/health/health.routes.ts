import { Router } from "express";

import type { DatabaseHealth } from "../../config/database.js";
import { ApiError } from "../../utils/ApiError.js";

export function createHealthRouter(
  database: DatabaseHealth,
  now: () => Date = () => new Date(),
): Router {
  const router = Router();

  router.get("/", async (_request, response, next) => {
    try {
      const databaseUp = await database.ping();
      if (!databaseUp) {
        // The special unavailable/down health body remains a product-owner decision.
        throw new ApiError(503, "DATABASE_UNAVAILABLE", "Database is unavailable.");
      }

      response.status(200).json({
        data: {
          status: "ok",
          database: "up",
          timestamp: now().toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
