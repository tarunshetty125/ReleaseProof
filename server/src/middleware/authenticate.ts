import type { RequestHandler } from "express";

import type { SessionService } from "../modules/auth/auth.jwt.js";
import { SESSION_COOKIE_NAME } from "../modules/auth/auth.cookies.js";
import { ApiError } from "../utils/ApiError.js";

export function createAuthenticate(sessions: SessionService): RequestHandler {
  return (request, _response, next) => {
    const token: unknown = request.cookies[SESSION_COOKIE_NAME];
    if (typeof token !== "string" || token.length === 0) {
      next(new ApiError(401, "AUTH_REQUIRED", "Authentication is required."));
      return;
    }

    try {
      request.auth = { userId: sessions.verify(token) };
      next();
    } catch (error) {
      next(error);
    }
  };
}
