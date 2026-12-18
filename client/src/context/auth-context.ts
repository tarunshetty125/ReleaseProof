import type { LoginRequest, RegisterRequest, UserDto } from "@releaseproof/contracts";
import { createContext } from "react";

export interface AuthContextValue {
  user: UserDto | null;
  loading: boolean;
  login(input: LoginRequest): Promise<UserDto>;
  register(input: RegisterRequest): Promise<UserDto>;
  logout(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
