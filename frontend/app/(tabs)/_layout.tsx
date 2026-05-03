import React from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "../../src/i18n";
import { COLORS } from "../../src/theme";

export default function TabsLayout() {
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.bg,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 72,
          paddingBottom: 14,
          paddingTop: 10,
        },
        tabBarActiveTintColor: COLORS.greenBright,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: t("tab_feed"),
          tabBarIcon: ({ color, size }) => <Ionicons name="pulse" size={size} color={color} />,
          tabBarTestID: "tab-feed",
        }}
      />
      <Tabs.Screen
        name="trends"
        options={{
          title: t("tab_trends"),
          tabBarIcon: ({ color, size }) => <Ionicons name="trending-up" size={size} color={color} />,
          tabBarTestID: "tab-trends",
        }}
      />
      <Tabs.Screen
        name="sentiment"
        options={{
          title: t("tab_sentiment"),
          tabBarIcon: ({ color, size }) => <Ionicons name="analytics" size={size} color={color} />,
          tabBarTestID: "tab-sentiment",
        }}
      />
      <Tabs.Screen
        name="predictions"
        options={{
          title: t("tab_predictions"),
          tabBarIcon: ({ color, size }) => <Ionicons name="telescope" size={size} color={color} />,
          tabBarTestID: "tab-predictions",
        }}
      />
    </Tabs>
  );
}
