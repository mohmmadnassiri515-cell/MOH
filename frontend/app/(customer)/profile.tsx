import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Avatar, Button } from "../../src/ui";

export default function Profile() {
  const router = useRouter();
  const { user, logout } = useAuth();

  function onLogout() {
    Alert.alert("تأكيد", "هل تريد تسجيل الخروج؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "خروج",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/role-select");
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: SPACING.lg }}>
        <View style={styles.header}>
          <Avatar name={user?.name} uri={user?.avatar} size={88} />
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.phone}>{user?.phone}</Text>
          <View style={styles.role}>
            <Ionicons name="person" size={14} color={COLORS.gold} />
            <Text style={styles.roleText}>حساب زبون</Text>
          </View>
        </View>

        <View style={styles.menu}>
          <MenuItem icon="document-text" label="طلباتي" onPress={() => router.push("/(customer)/orders")} />
          <MenuItem icon="chatbubbles" label="الرسائل" onPress={() => router.push("/(customer)/chats")} />
          <MenuItem icon="information-circle" label="عن التطبيق" onPress={() => Alert.alert("عن التطبيق", "مهن العراق - منصة الخدمات المهنية الاحترافية")} />
          <MenuItem icon="shield-checkmark" label="الخصوصية والأمان" onPress={() => Alert.alert("الخصوصية", "بياناتك محمية ومشفرة عبر معايير عالمية")} />
        </View>

        <Button testID="logout-btn" label="تسجيل الخروج" variant="danger" icon="log-out" onPress={onLogout} style={{ marginTop: SPACING.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, label, onPress }: any) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.item}>
      <View style={styles.itemIcon}>
        <Ionicons name={icon} size={18} color={COLORS.primary} />
      </View>
      <Text style={styles.itemLabel}>{label}</Text>
      <Ionicons name="chevron-back" size={18} color={COLORS.textSecondary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", marginBottom: SPACING.xl },
  name: { fontFamily: FONTS.h2, fontSize: 22, color: COLORS.textPrimary, marginTop: SPACING.md },
  phone: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  role: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    marginTop: SPACING.md,
  },
  roleText: { fontFamily: FONTS.bodyBold, color: COLORS.gold, fontSize: 12 },
  menu: { gap: SPACING.sm },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  itemLabel: { flex: 1, fontFamily: FONTS.bodyMedium, fontSize: 14, color: COLORS.textPrimary },
});
