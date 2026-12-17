import type { Request } from "express";

import { ApiError } from "../utils/ApiError.js";

export interface AuthContext {
  userId: string;
}

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthContext;
  }
}

export function getAuthContext(request: Request): AuthContext {
  if (request.auth === undefined)
    throw new ApiError(401, "AUTH_REQUIRED", "Authentication is required.");
  return request.auth;
}
