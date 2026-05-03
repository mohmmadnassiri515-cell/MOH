import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

/**
 * Secure storage that uses iOS Keychain / Android Keystore when available
 * and falls back to AsyncStorage on web (where SecureStore is unavailable).
 */
const useSecure = Platform.OS === "ios" || Platform.OS === "android";

export const secureStorage = {
  async set(key: string, value: string) {
    if (useSecure) {
      try {
        await SecureStore.setItemAsync(key, value);
        return;
      } catch {
        // fall back silently
      }
    }
    await AsyncStorage.setItem(key, value);
  },
  async get(key: string): Promise<string | null> {
    if (useSecure) {
      try {
        const v = await SecureStore.getItemAsync(key);
        if (v != null) return v;
      } catch {
        // fall through
      }
    }
    return AsyncStorage.getItem(key);
  },
  async remove(key: string) {
    if (useSecure) {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch {
        // ignore
      }
    }
    await AsyncStorage.removeItem(key);
  },
};
