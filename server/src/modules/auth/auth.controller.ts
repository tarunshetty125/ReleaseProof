import {
  loginRequestSchema,
  registerRequestSchema,
  type AuthResponse,
} from "@releaseproof/contracts";
import type { RequestHandler } from "express";

import type { AppConfig } from "../../config/env.js";
import { getAuthContext } from "../../types/auth.types.js";
import { ApiError } from "../../utils/ApiError.js";
import type { UserRepository } from "../user/user.repository.js";
import { toUserDto } from "../user/user.mapper.js";
import { clearSessionCookie, setSessionCookie } from "./auth.cookies.js";
import type { AuthService } from "./auth.service.js";

export interface AuthController {
  register: RequestHandler;
  login: RequestHandler;
  logout: RequestHandler;
  me: RequestHandler;
}

export function createAuthController(
  service: AuthService,
  repository: UserRepository,
  config: AppConfig,
): AuthController {
  return {
    register: async (request, response, next) => {
      try {
        const input = registerRequestSchema.parse(request.body);
        const result = await service.register(input);
        setSessionCookie(response, result.sessionToken, config);
        const body: AuthResponse = { data: { user: result.user } };
        response.status(201).json(body);
      } catch (error) {
        next(error);
      }
    },

    login: async (request, response, next) => {
      try {
        const input = loginRequestSchema.parse(request.body);
        const result = await service.login(input);
        setSessionCookie(response, result.sessionToken, config);
        const body: AuthResponse = { data: { user: result.user } };
        response.status(200).json(body);
      } catch (error) {
        next(error);
      }
    },

    logout: (_request, response) => {
      clearSessionCookie(response, config);
      response.status(204).end();
    },

    me: async (request, response, next) => {
      try {
        const { userId } = getAuthContext(request);
        const user = await repository.findById(userId);
        if (user === null)
          throw new ApiError(401, "INVALID_SESSION", "Session is invalid or expired.");
        const body: AuthResponse = { data: { user: toUserDto(user) } };
        response.status(200).json(body);
      } catch (error) {
        next(error);
      }
    },
  };
}
