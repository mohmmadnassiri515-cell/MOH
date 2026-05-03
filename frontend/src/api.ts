import axios from "axios";
import { secureStorage } from "./secureStore";

const BASE_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const token = await secureStorage.get("pulse_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const TOKEN_KEY = "pulse_token";
export const USER_KEY = "pulse_user";

export function extractError(e: any): string {
  const d = e?.response?.data?.detail;
  if (!d) return e?.message || "حدث خطأ ما";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x: any) => x?.msg || JSON.stringify(x)).join(" • ");
  return String(d);
}
