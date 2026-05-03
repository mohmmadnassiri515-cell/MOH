import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, tokenStore, apiErrorMessage } from "./api";

export type Role = "customer" | "technician" | "admin";
export type User = {
  id: string;
  name: string;
  phone: string;
  role: Role;
  avatar?: string | null;
  category_id?: string | null;
  city?: string | null;
  bio?: string | null;
  experience_years?: number;
  is_verified?: boolean;
  is_approved?: boolean;
  is_available?: boolean;
  rating_avg?: number;
  rating_count?: number;
  wallet_balance?: number;
  subscription_expires?: string;
  gallery?: string[];
  lat?: number;
  lng?: number;
};

type Ctx = {
  user: User | null | undefined; // undefined = loading
  login: (phone: string, password: string) => Promise<User>;
  register: (payload: any) => Promise<User>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  updateLocal: (patch: Partial<User>) => void;
};

const AuthContext = createContext<Ctx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  async function bootstrap() {
    const token = await tokenStore.get();
    if (!token) {
      setUser(null);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      await tokenStore.clear();
      setUser(null);
    }
  }

  useEffect(() => {
    bootstrap();
  }, []);

  async function login(phone: string, password: string) {
    const { data } = await api.post("/auth/login", { phone, password });
    await tokenStore.set(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(payload: any) {
    const { data } = await api.post("/auth/register", payload);
    await tokenStore.set(data.token);
    setUser(data.user);
    return data.user;
  }

  async function refresh() {
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch (e) {
      // ignore
    }
  }

  async function logout() {
    await tokenStore.clear();
    setUser(null);
  }

  function updateLocal(patch: Partial<User>) {
    setUser((u) => (u ? { ...u, ...patch } : u));
  }

  return (
    <AuthContext.Provider value={{ user, login, register, refresh, logout, updateLocal }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { apiErrorMessage };
