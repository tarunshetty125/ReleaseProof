import type { LoginRequest, RegisterRequest, UserDto } from "@releaseproof/contracts";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import * as authApi from "@/api/auth.api.js";
import { AuthContext, type AuthContextValue } from "./auth-context.js";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    authApi
      .me(controller.signal)
      .then((currentUser) => {
        if (!controller.signal.aborted) setUser(currentUser);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const onUnauthorized = () => setUser(null);
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => {
      controller.abort();
      window.removeEventListener("auth:unauthorized", onUnauthorized);
    };
  }, []);

  const login = useCallback(async (input: LoginRequest) => {
    const currentUser = await authApi.login(input);
    setUser(currentUser);
    return currentUser;
  }, []);

  const register = useCallback(async (input: RegisterRequest) => {
    const currentUser = await authApi.register(input);
    setUser(currentUser);
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
