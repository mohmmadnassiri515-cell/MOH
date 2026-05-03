import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth } from "../../src/AuthContext";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

const Stat = ({ icon, label, value, color }: any) => (
  <View style={[styles.stat, { borderTopColor: color }]}>
    <View style={[styles.statIcon, { backgroundColor: color + "22" }]}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

const MenuCard = ({ icon, label, onPress, color }: any) => (
  <TouchableOpacity style={styles.menuCard} onPress={onPress}>
    <View style={[styles.menuIcon, { backgroundColor: color }]}>
      <Ionicons name={icon} size={28} color="#fff" />
    </View>
    <Text style={styles.menuLabel}>{label}</Text>
  </TouchableOpacity>
);

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { user, logout } = useAuth();

  useFocusEffect(useCallback(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/dashboard");
        setStats(data);
      } catch {}
      setLoading(false);
    })();
  }, []));

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>مرحباً {user?.name?.split(" ")[0]}</Text>
          <Text style={styles.sub}>لوحة إدارة رونق بيوتي</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
          <Text style={styles.section}>إحصائيات</Text>
          <View style={styles.stats}>
            <Stat icon="cash-outline" label="إجمالي المبيعات" value={`${stats?.total_sales || 0} $`} color={COLORS.primary} />
            <Stat icon="time-outline" label="طلبات معلقة" value={stats?.pending_orders || 0} color={COLORS.accent} />
            <Stat icon="receipt-outline" label="إجمالي الطلبات" value={stats?.total_orders || 0} color="#3B82F6" />
            <Stat icon="people-outline" label="المستخدمون" value={stats?.total_users || 0} color="#8B5CF6" />
            <Stat icon="cube-outline" label="المنتجات" value={stats?.total_products || 0} color={COLORS.success} />
          </View>

          <Text style={styles.section}>الإدارة</Text>
          <View style={styles.menu}>
            <MenuCard icon="cube" label="المنتجات" color={COLORS.primary} onPress={() => router.push("/admin/products" as any)} />
            <MenuCard icon="grid" label="الفئات" color={COLORS.accent} onPress={() => router.push("/admin/categories" as any)} />
            <MenuCard icon="receipt" label="الطلبات" color="#3B82F6" onPress={() => router.push("/admin/orders" as any)} />
            <MenuCard icon="people" label="العملاء" color="#8B5CF6" onPress={() => router.push("/admin/customers" as any)} />
            <MenuCard icon="pricetag" label="الكوبونات" color={COLORS.success} onPress={() => router.push("/admin/coupons" as any)} />
          </View>

          {stats?.recent_orders?.length > 0 && (
            <>
              <Text style={styles.section}>آخر الطلبات</Text>
              {stats.recent_orders.map((o: any) => (
                <TouchableOpacity key={o.id} style={styles.orderItem} onPress={() => router.push(`/order/${o.id}` as any)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderId}>#{o.id.slice(0, 8).toUpperCase()}</Text>
                    <Text style={styles.orderEmail}>{o.user_email}</Text>
                  </View>
                  <Text style={styles.orderTotal}>{o.total.toFixed(2)} $</Text>
                </TouchableOpacity>
              ))}
            </>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center",
    padding: SPACING.md, backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  hello: { color: "#fff", fontSize: FONTS.size.xl, fontWeight: "900" },
  sub: { color: COLORS.secondary, fontSize: FONTS.size.sm, marginTop: 2 },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  section: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginTop: SPACING.md, marginBottom: SPACING.sm },
  stats: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 },
  stat: {
    width: "48%", backgroundColor: "#fff", padding: SPACING.md,
    borderRadius: RADIUS.xl, borderTopWidth: 4,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  statIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statLabel: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right" },
  statValue: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, marginTop: 4, textAlign: "right" },
  menu: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 10 },
  menuCard: {
    width: "31%", backgroundColor: "#fff", padding: SPACING.md,
    borderRadius: RADIUS.xl, alignItems: "center",
    borderWidth: 1, borderColor: COLORS.border,
  },
  menuIcon: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  menuLabel: { fontSize: FONTS.size.sm, fontWeight: "700", color: COLORS.textPrimary },
  orderItem: {
    flexDirection: "row-reverse", backgroundColor: "#fff", padding: SPACING.md,
    borderRadius: RADIUS.xl, marginBottom: 8, alignItems: "center",
    borderWidth: 1, borderColor: COLORS.border,
  },
  orderId: { fontSize: FONTS.size.md, fontWeight: "900", color: COLORS.primary, textAlign: "right" },
  orderEmail: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right" },
  orderTotal: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.primary },
});
