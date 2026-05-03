import React, { useEffect } from "react";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, StyleSheet } from "react-native";
import { COLORS, FONTS } from "../../src/theme";
import { useAuth } from "../../src/AuthContext";
import { useCart } from "../../src/CartContext";

export default function TabsLayout() {
  const { user, loading } = useAuth();
  const { totalItems } = useCart();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/(auth)/login" as any);
    if (!loading && user?.role === "admin") router.replace("/admin" as any);
  }, [loading, user]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          height: 70,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="index" options={{
        title: "الرئيسية",
        tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
      }} />
      <Tabs.Screen name="categories" options={{
        title: "الأقسام",
        tabBarIcon: ({ color, size }) => <Ionicons name="grid" size={size} color={color} />,
      }} />
      <Tabs.Screen name="cart" options={{
        title: "السلة",
        tabBarIcon: ({ color, size }) => (
          <View>
            <Ionicons name="bag-handle" size={size} color={color} />
            {totalItems > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{totalItems}</Text></View>
            )}
          </View>
        ),
      }} />
      <Tabs.Screen name="wishlist" options={{
        title: "المفضلة",
        tabBarIcon: ({ color, size }) => <Ionicons name="heart" size={size} color={color} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: "حسابي",
        tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
      }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute", top: -6, left: -8,
    backgroundColor: COLORS.primary,
    borderRadius: 10, minWidth: 18, height: 18,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 4,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
});
