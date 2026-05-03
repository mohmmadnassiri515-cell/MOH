import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, TOKEN_KEY, USER_KEY } from "./api";
import { secureStorage } from "./secureStore";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  medical_profile_completed: boolean;
};

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, phone: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = (u: User) => {
    setUserState(u);
    secureStorage.set(USER_KEY, JSON.stringify(u));
  };

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      setUserState(null);
      await secureStorage.remove(TOKEN_KEY);
      await secureStorage.remove(USER_KEY);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const token = await secureStorage.get(TOKEN_KEY);
      const cachedUser = await secureStorage.get(USER_KEY);
      if (token && cachedUser) {
        try {
          setUserState(JSON.parse(cachedUser));
        } catch {
          // ignore malformed
        }
        refresh();
      }
      setLoading(false);
    })();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const { data } = await api.post("/auth/login", { email, password });
    await secureStorage.set(TOKEN_KEY, data.token);
    await secureStorage.set(USER_KEY, JSON.stringify(data.user));
    setUserState(data.user);
    return data.user;
  };

  const register = async (name: string, email: string, phone: string, password: string) => {
    const { data } = await api.post("/auth/register", { name, email, phone, password });
    await secureStorage.set(TOKEN_KEY, data.token);
    await secureStorage.set(USER_KEY, JSON.stringify(data.user));
    setUserState(data.user);
    return data.user;
  };

  const logout = async () => {
    await secureStorage.remove(TOKEN_KEY);
    await secureStorage.remove(USER_KEY);
    setUserState(null);
  };

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, refresh, setUser }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
