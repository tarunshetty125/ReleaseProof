import {
  authResponseSchema,
  type AuthResponse,
  type LoginRequest,
  type RegisterRequest,
  type UserDto,
} from "@releaseproof/contracts";

import { axiosInstance } from "./axios.js";
import { parseWithSchema, requestConfig } from "./contract.js";

export async function register(input: RegisterRequest): Promise<UserDto> {
  const response = await axiosInstance.post<AuthResponse>("/auth/register", input);
  return parseWithSchema(authResponseSchema, response.data).data.user;
}

export async function login(input: LoginRequest): Promise<UserDto> {
  const response = await axiosInstance.post<AuthResponse>("/auth/login", input);
  return parseWithSchema(authResponseSchema, response.data).data.user;
}

export async function logout(): Promise<void> {
  await axiosInstance.post("/auth/logout");
}

export async function me(signal?: AbortSignal): Promise<UserDto> {
  const response = await axiosInstance.get<AuthResponse>("/auth/me", requestConfig(signal));
  return parseWithSchema(authResponseSchema, response.data).data.user;
}
