import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";

import { ApiError } from "../utils/ApiError.js";

interface RateLimitOptions {
  windowMs: number;
  max: number;
}

export function createAuthenticationRateLimiter(options: RateLimitOptions): RequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_request, _response, next) => {
      next(new ApiError(429, "RATE_LIMITED", "Too many requests. Please try again later."));
    },
  });
}
