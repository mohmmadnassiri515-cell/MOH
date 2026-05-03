import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/AuthContext";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

const MenuItem = ({ icon, title, onPress, testID }: any) => (
  <TouchableOpacity style={styles.menuItem} onPress={onPress} testID={testID}>
    <View style={styles.menuIcon}>
      <Ionicons name={icon} size={22} color={COLORS.primary} />
    </View>
    <Text style={styles.menuText}>{title}</Text>
    <Ionicons name="chevron-back" size={20} color={COLORS.textMuted} />
  </TouchableOpacity>
);

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
        {/* Profile header */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.[0] || "ع"}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        {/* Wallet summary */}
        <View style={styles.walletCard}>
          <View>
            <Text style={styles.walletLabel}>محفظتي</Text>
            <Text style={styles.walletValue}>{(user?.wallet_balance || 0).toFixed(2)} $</Text>
          </View>
          <View style={styles.walletDivider} />
          <View>
            <Text style={styles.walletLabel}>نقاط الولاء</Text>
            <Text style={styles.walletValue}>{user?.loyalty_points || 0}</Text>
          </View>
        </View>

        <View style={styles.menuBox}>
          <MenuItem icon="bag-handle-outline" title="طلباتي" onPress={() => router.push("/orders" as any)} testID="menu-orders" />
          <MenuItem icon="heart-outline" title="المفضلة" onPress={() => router.push("/(tabs)/wishlist" as any)} />
          <MenuItem icon="location-outline" title="عناويني" onPress={() => router.push("/addresses" as any)} testID="menu-addresses" />
        </View>

        <View style={styles.menuBox}>
          <MenuItem icon="information-circle-outline" title="عن التطبيق" onPress={() => {}} />
          <MenuItem icon="help-circle-outline" title="المساعدة" onPress={() => {}} />
          <MenuItem icon="call-outline" title="تواصلي معنا" onPress={() => {}} />
        </View>

        <TouchableOpacity style={styles.logout} onPress={logout} testID="logout-btn">
          <Ionicons name="log-out-outline" size={22} color={COLORS.destructive} />
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  profileCard: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.xl,
    padding: SPACING.lg, alignItems: "center",
    borderWidth: 2, borderColor: COLORS.accent,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.accent,
    alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: "#fff",
  },
  avatarText: { color: COLORS.primary, fontSize: 32, fontWeight: "900" },
  name: { color: "#fff", fontSize: FONTS.size.xl, fontWeight: "900", marginTop: 10 },
  email: { color: COLORS.secondary, fontSize: FONTS.size.sm, marginTop: 4 },
  walletCard: {
    flexDirection: "row-reverse", alignItems: "center",
    backgroundColor: "#fff", borderRadius: RADIUS.xl,
    padding: SPACING.md, marginTop: SPACING.md,
    justifyContent: "space-around",
    borderWidth: 1, borderColor: COLORS.border,
  },
  walletLabel: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "center" },
  walletValue: { fontSize: FONTS.size.xl, color: COLORS.primary, fontWeight: "900", marginTop: 4, textAlign: "center" },
  walletDivider: { width: 1, height: 40, backgroundColor: COLORS.border },
  menuBox: {
    backgroundColor: "#fff", borderRadius: RADIUS.xl,
    marginTop: SPACING.md, overflow: "hidden",
    borderWidth: 1, borderColor: COLORS.border,
  },
  menuItem: {
    flexDirection: "row-reverse", alignItems: "center",
    padding: SPACING.md, gap: 12,
    borderBottomWidth: 1, borderColor: COLORS.border,
  },
  menuIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.secondary,
    alignItems: "center", justifyContent: "center",
  },
  menuText: { flex: 1, fontSize: FONTS.size.md, fontWeight: "600", color: COLORS.textPrimary, textAlign: "right" },
  logout: {
    flexDirection: "row-reverse", alignItems: "center", justifyContent: "center",
    gap: 8, padding: SPACING.md, marginTop: SPACING.md,
  },
  logoutText: { color: COLORS.destructive, fontSize: FONTS.size.md, fontWeight: "700" },
});
