import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../src/theme";

export default function RoleSelect() {
  const router = useRouter();
  const taps = useRef<number[]>([]);
  const [adminHint, setAdminHint] = useState(false);
  const [tapCount, setTapCount] = useState(0);

  function openAdmin() {
    setAdminHint(true);
    setTimeout(() => router.push({ pathname: "/login", params: { admin: "1" } }), 250);
  }

  function onLogoTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    setTapCount(taps.current.length);
    if (taps.current.length >= 3) {
      taps.current = [];
      setTapCount(0);
      openAdmin();
      return;
    }
    // Auto-reset after 2.5s of inactivity
    setTimeout(() => {
      const last = taps.current[taps.current.length - 1];
      if (last && Date.now() - last >= 2500) {
        taps.current = [];
        setTapCount(0);
      }
    }, 2600);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.primary }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onLogoTap}
            onLongPress={openAdmin}
            delayLongPress={700}
            activeOpacity={0.7}
            testID="role-logo"
            hitSlop={40}
            style={styles.logoBadge}
          >
            <Ionicons name="hammer" size={28} color={COLORS.primaryDark} />
          </TouchableOpacity>
          <Text style={styles.title}>مِهَن العراق</Text>
          <Text style={styles.subtitle}>أهلاً بك. اختر طريقة استخدامك للتطبيق</Text>

          {tapCount > 0 && tapCount < 3 && (
            <View style={styles.tapDots} testID="role-tap-indicator">
              {[1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.tapDot,
                    { backgroundColor: i <= tapCount ? COLORS.gold : "rgba(212,175,55,0.3)" },
                  ]}
                />
              ))}
              <Text style={styles.tapHint}>اضغط {3 - tapCount} مرة للإدارة</Text>
            </View>
          )}

          {adminHint && (
            <View style={styles.adminHint}>
              <Ionicons name="shield-checkmark" size={16} color={COLORS.gold} />
              <Text style={styles.adminHintText}>دخول الإدارة...</Text>
            </View>
          )}
        </View>

        <Pressable
          testID="role-customer"
          style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
          onPress={() => router.push({ pathname: "/login", params: { role: "customer" } })}
        >
          <View style={[styles.iconBubble, { backgroundColor: COLORS.secondary }]}>
            <Ionicons name="person" size={32} color={COLORS.textInverse} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>أنا زبون</Text>
            <Text style={styles.cardDesc}>ابحث عن فني موثوق قريب منك بثوانٍ</Text>
          </View>
          <Ionicons name="chevron-back" size={22} color={COLORS.textSecondary} />
        </Pressable>

        <Pressable
          testID="role-technician"
          style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
          onPress={() => router.push({ pathname: "/login", params: { role: "technician" } })}
        >
          <View style={[styles.iconBubble, { backgroundColor: COLORS.gold }]}>
            <Ionicons name="construct" size={32} color={COLORS.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>أنا فني</Text>
            <Text style={styles.cardDesc}>استقبل طلبات جديدة وطوّر دخلك</Text>
          </View>
          <Ionicons name="chevron-back" size={22} color={COLORS.textSecondary} />
        </Pressable>

        <View style={styles.features}>
          <FeatureRow icon="flash" text="طلبات فورية عبر الإشعارات" />
          <FeatureRow icon="shield-checkmark" text="فنيون موثقون من الإدارة" />
          <FeatureRow icon="chatbubbles" text="دردشة لحظية مع مشاركة الموقع والصور" />
        </View>

        {/* Subtle admin entry — visible but understated */}
        <View style={styles.adminEntryRow}>
          <Pressable
            testID="admin-entry-btn"
            onPress={() => router.push({ pathname: "/login", params: { admin: "1" } })}
            style={({ pressed }) => [styles.adminEntry, pressed && { opacity: 0.6 }]}
            hitSlop={20}
          >
            <Ionicons name="shield-checkmark" size={14} color={COLORS.gold} />
            <Text style={styles.adminEntryText}>دخول الإدارة</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureRow({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Ionicons name={icon} size={16} color={COLORS.gold} />
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  header: { alignItems: "center", marginTop: SPACING.xl, marginBottom: SPACING.xl },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.md,
  },
  title: { fontFamily: FONTS.h1, fontSize: 32, color: COLORS.textInverse },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.goldLight,
    marginTop: SPACING.sm,
    textAlign: "center",
    opacity: 0.9,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    gap: SPACING.md,
    ...SHADOWS.md,
  },
  iconBubble: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontFamily: FONTS.h2, fontSize: 20, color: COLORS.textPrimary },
  cardDesc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  features: { marginTop: SPACING.xl, gap: SPACING.md },
  featureRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(212,175,55,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { fontFamily: FONTS.bodyMedium, fontSize: 14, color: COLORS.goldLight, flex: 1 },
  adminHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: "rgba(212,175,55,0.15)",
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  adminHintText: { fontFamily: FONTS.bodyBold, color: COLORS.gold, fontSize: 12 },
  tapDots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: "rgba(212,175,55,0.08)",
  },
  tapDot: { width: 8, height: 8, borderRadius: 4 },
  tapHint: { fontFamily: FONTS.bodyMedium, color: COLORS.goldLight, fontSize: 11, marginStart: 6 },
  adminEntryRow: { alignItems: "center", marginTop: SPACING.xl },
  adminEntry: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.4)",
    backgroundColor: "rgba(212,175,55,0.08)",
  },
  adminEntryText: { fontFamily: FONTS.bodyBold, color: COLORS.gold, fontSize: 12 },
});
