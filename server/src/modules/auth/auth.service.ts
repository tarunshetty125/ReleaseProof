import type { LoginRequest, RegisterRequest, UserDto } from "@releaseproof/contracts";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

import { ApiError } from "../../utils/ApiError.js";
import { toUserDto } from "../user/user.mapper.js";
import type { UserRepository } from "../user/user.repository.js";
import type { SessionService } from "./auth.jwt.js";

const BCRYPT_COST = 12;

export interface AuthenticatedUser {
  user: UserDto;
  sessionToken: string;
}

export interface AuthService {
  register(input: RegisterRequest): Promise<AuthenticatedUser>;
  login(input: LoginRequest): Promise<AuthenticatedUser>;
}

function isDuplicateEmailError(error: unknown): boolean {
  return error instanceof mongoose.mongo.MongoServerError && error.code === 11000;
}

function invalidCredentials(): ApiError {
  return new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
}

export function createAuthService(
  repository: UserRepository,
  sessions: SessionService,
): AuthService {
  return {
    async register(input) {
      const email = input.email.toLowerCase();
      const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

      try {
        const user = await repository.create({ name: input.name, email, passwordHash });
        return { user: toUserDto(user), sessionToken: sessions.issue(user.id) };
      } catch (error) {
        if (isDuplicateEmailError(error)) {
          throw new ApiError(
            409,
            "EMAIL_ALREADY_EXISTS",
            "An account with this email already exists.",
          );
        }
        throw error;
      }
    },

    async login(input) {
      const credentials = await repository.findCredentialsByEmail(input.email.toLowerCase());
      if (credentials === null) throw invalidCredentials();

      const validPassword = await bcrypt.compare(input.password, credentials.passwordHash);
      if (!validPassword) throw invalidCredentials();

      return { user: toUserDto(credentials), sessionToken: sessions.issue(credentials.id) };
    },
  };
}
