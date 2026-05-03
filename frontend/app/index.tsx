/**
 * Splash → routes to role-select / customer / technician / admin based on auth state.
 * Triple-tap on the logo opens hidden admin login.
 */
import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../src/auth";
import { COLORS, FONTS, SPACING, RADIUS } from "../src/theme";

export default function Index() {
  const router = useRouter();
  const { user } = useAuth();
  const taps = useRef<number[]>([]);
  const [adminHint, setAdminHint] = useState(false);

  useEffect(() => {
    if (user === undefined) return;
    // Give a short splash hold
    const t = setTimeout(() => {
      if (user === null) {
        router.replace("/role-select");
      } else if (user.role === "customer") {
        router.replace("/(customer)/home");
      } else if (user.role === "technician") {
        router.replace("/(technician)/dashboard");
      } else if (user.role === "admin") {
        router.replace("/(admin)");
      }
    }, 900);
    return () => clearTimeout(t);
  }, [user, router]);

  function onLogoTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 900), now];
    if (taps.current.length >= 3) {
      taps.current = [];
      setAdminHint(true);
      setTimeout(() => router.replace({ pathname: "/login", params: { admin: "1" } }), 200);
    }
  }

  return (
    <View style={styles.container}>
      <Pressable onPress={onLogoTap} testID="splash-logo" style={styles.logoBox} hitSlop={20}>
        <View style={styles.badge}>
          <Ionicons name="hammer" size={36} color={COLORS.primaryDark} />
        </View>
        <Text style={styles.title}>مِهَن العراق</Text>
        <Text style={styles.subtitle}>منصة الخدمات المهنية الاحترافية</Text>
      </Pressable>

      <ActivityIndicator color={COLORS.gold} style={{ marginTop: SPACING.xxl }} />

      <View style={styles.footer}>
        <Text style={styles.footerText}>صُنع بفخر في العراق</Text>
      </View>

      {adminHint && (
        <View style={styles.adminHint} testID="admin-hint">
          <Ionicons name="shield-checkmark" size={18} color={COLORS.gold} />
          <Text style={styles.adminHintText}>دخول الإدارة</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.lg,
  },
  logoBox: { alignItems: "center" },
  badge: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.lg,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  title: { fontFamily: FONTS.h1, fontSize: 40, color: COLORS.textInverse, letterSpacing: 0.5 },
  subtitle: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 15,
    color: COLORS.goldLight,
    marginTop: SPACING.sm,
    opacity: 0.9,
  },
  footer: { position: "absolute", bottom: SPACING.xl, alignItems: "center" },
  footerText: { fontFamily: FONTS.body, color: COLORS.textDisabled, fontSize: 13 },
  adminHint: {
    position: "absolute",
    top: SPACING.xxl,
    backgroundColor: "rgba(212,175,55,0.12)",
    borderColor: COLORS.gold,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  adminHintText: { color: COLORS.gold, fontFamily: FONTS.bodyBold, fontSize: 13 },
});
