/**
 * API client with JWT Bearer token management (expo-secure-store on native, localStorage on web).
 */
import axios, { AxiosInstance } from "axios";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
export const API_BASE = `${BASE_URL}/api`;

const TOKEN_KEY = "mihan_iraq_token";

async function getItem(k: string) {
  if (Platform.OS === "web") {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(k) : null;
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(k);
}
async function setItem(k: string, v: string) {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(k, v);
    } catch {}
    return;
  }
  return SecureStore.setItemAsync(k, v);
}
async function deleteItem(k: string) {
  if (Platform.OS === "web") {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(k);
    } catch {}
    return;
  }
  return SecureStore.deleteItemAsync(k);
}

export const tokenStore = {
  get: () => getItem(TOKEN_KEY),
  set: (t: string) => setItem(TOKEN_KEY, t),
  clear: () => deleteItem(TOKEN_KEY),
};

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  const token = await tokenStore.get();
  if (token) {
    config.headers = config.headers || {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

export function apiErrorMessage(err: any): string {
  const d = err?.response?.data?.detail;
  if (!d) return err?.message || "حدث خطأ غير متوقع";
  if (typeof d === "string") return d;
  if (Array.isArray(d))
    return d.map((e: any) => e?.msg || JSON.stringify(e)).join(" - ");
  if (d?.msg) return d.msg;
  return String(d);
}

export function buildWsUrl(token: string): string {
  // Convert https → wss, http → ws
  const url = (BASE_URL || "").replace(/^http/, "ws");
  return `${url}/api/ws?token=${encodeURIComponent(token)}`;
}
