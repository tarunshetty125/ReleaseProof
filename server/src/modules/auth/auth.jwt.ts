import { objectIdSchema } from "@releaseproof/contracts";
import jwt from "jsonwebtoken";
import { z } from "zod";

import type { AppConfig } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { SESSION_LIFETIME_SECONDS } from "./auth.cookies.js";

export const JWT_ISSUER = "releaseproof";
export const JWT_AUDIENCE = "releaseproof-web";

const payloadSchema = z.object({
  sub: objectIdSchema,
  iat: z.number(),
  exp: z.number(),
  iss: z.literal(JWT_ISSUER),
  aud: z.literal(JWT_AUDIENCE),
});

export interface SessionService {
  issue(userId: string): string;
  verify(token: string): string;
}

export function createSessionService(config: AppConfig): SessionService {
  return {
    issue(userId) {
      return jwt.sign({}, config.JWT_SECRET, {
        algorithm: "HS256",
        subject: userId,
        expiresIn: SESSION_LIFETIME_SECONDS,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
    },
    verify(token) {
      try {
        const payload = jwt.verify(token, config.JWT_SECRET, {
          algorithms: ["HS256"],
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        });
        if (typeof payload === "string") throw new Error("Unexpected JWT payload.");
        return payloadSchema.parse(payload).sub;
      } catch {
        throw new ApiError(401, "INVALID_SESSION", "Session is invalid or expired.");
      }
    },
  };
}
