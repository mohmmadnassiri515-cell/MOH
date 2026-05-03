import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../src/theme";

export default function RoleSelect() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.primary }}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Ionicons name="hammer" size={28} color={COLORS.primaryDark} />
          </View>
          <Text style={styles.title}>مِهَن العراق</Text>
          <Text style={styles.subtitle}>أهلاً بك. اختر طريقة استخدامك للتطبيق</Text>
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
});
