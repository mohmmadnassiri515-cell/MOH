/**
 * Splash → routes to role-select / customer / technician / admin based on auth state.
 * Triple-tap on the logo opens hidden admin login.
 * The auto-redirect is canceled when the user starts tapping so the triple-tap isn't raced.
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
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const [adminHint, setAdminHint] = useState(false);

  useEffect(() => {
    if (user === undefined) return;
    // Give a short splash hold — user can tap to cancel and access admin
    redirectTimer.current = setTimeout(() => {
      if (user === null) {
        router.replace("/role-select");
      } else if (user.role === "customer") {
        router.replace("/(customer)/home");
      } else if (user.role === "technician") {
        router.replace("/(technician)/dashboard");
      } else if (user.role === "admin") {
        router.replace("/(admin)");
      }
    }, 1500);
    return () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    };
  }, [user, router]);

  function onLogoTap() {
    // Cancel auto-redirect when user starts interacting
    if (redirectTimer.current) {
      clearTimeout(redirectTimer.current);
      redirectTimer.current = null;
    }
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    setTapCount(taps.current.length);
    if (taps.current.length >= 3) {
      taps.current = [];
      setAdminHint(true);
      setTimeout(() => router.push({ pathname: "/login", params: { admin: "1" } }), 300);
      return;
    }
    // Reset tap count after 2.5s of inactivity and continue normal redirect
    setTimeout(() => {
      const stillStale = taps.current.length > 0 && Date.now() - taps.current[taps.current.length - 1] >= 2500;
      if (stillStale) {
        taps.current = [];
        setTapCount(0);
        // Re-arm redirect
        if (user !== undefined && !redirectTimer.current) {
          if (user === null) router.replace("/role-select");
          else if (user.role === "customer") router.replace("/(customer)/home");
          else if (user.role === "technician") router.replace("/(technician)/dashboard");
          else if (user.role === "admin") router.replace("/(admin)");
        }
      }
    }, 2600);
  }

  return (
    <View style={styles.container}>
      <Pressable onPress={onLogoTap} testID="splash-logo" style={styles.logoBox} hitSlop={40}>
        <View style={styles.badge} pointerEvents="none">
          <Ionicons name="hammer" size={36} color={COLORS.primaryDark} />
        </View>
        <Text style={styles.title} pointerEvents="none">مِهَن العراق</Text>
        <Text style={styles.subtitle} pointerEvents="none">منصة الخدمات المهنية الاحترافية</Text>
      </Pressable>

      {/* Tap indicator */}
      {tapCount > 0 && tapCount < 3 && (
        <View style={styles.tapDots} testID="tap-indicator">
          {[1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.tapDot,
                { backgroundColor: i <= tapCount ? COLORS.gold : "rgba(212,175,55,0.3)" },
              ]}
            />
          ))}
          <Text style={styles.tapHint}>اضغط {3 - tapCount} مرة إضافية للإدارة</Text>
        </View>
      )}

      {tapCount === 0 && <ActivityIndicator color={COLORS.gold} style={{ marginTop: SPACING.xxl }} />}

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
  tapDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: SPACING.xxl,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    backgroundColor: "rgba(212,175,55,0.08)",
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.3)",
  },
  tapDot: { width: 8, height: 8, borderRadius: 4 },
  tapHint: { fontFamily: FONTS.bodyMedium, color: COLORS.goldLight, fontSize: 12, marginStart: 8 },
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
