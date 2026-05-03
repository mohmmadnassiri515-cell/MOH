import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { I18nManager, Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../src/AuthContext";
import { CartProvider } from "../src/CartContext";
import { StatusBar } from "expo-status-bar";

// Force LTR layout to avoid complicated RTL mirror issues in this preview environment.
// Arabic text direction is handled per-component via textAlign/flexDirection rules.
if (I18nManager.isRTL) {
  try { I18nManager.forceRTL(false); I18nManager.allowRTL(false); } catch {}
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
