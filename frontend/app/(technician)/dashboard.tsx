import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth, apiErrorMessage } from "../../src/auth";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Avatar, Stars, VerifiedBadge, Button } from "../../src/ui";
import { formatIQD, orderStatusAr, timeAgo } from "../../src/utils";

type Order = {
  id: string;
  customer_id: string;
  customer_name: string;
  description: string;
  address: string;
  status: string;
  created_at: string;
};

export default function Dashboard() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Order[]>("/orders");
      setOrders(data);
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const today = new Date().toDateString();
  const todayCount = orders.filter((o) => new Date(o.created_at).toDateString() === today).length;
  const pending = orders.filter((o) => o.status === "pending");

  async function act(orderId: string, action: "accept" | "reject") {
    try {
      await api.post(`/orders/${orderId}/action`, { action });
      load();
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        {/* Premium header */}
        <View style={styles.hero}>
          <View style={styles.heroInner}>
            <Avatar uri={user?.avatar} name={user?.name} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={styles.heroHello}>أهلاً</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={styles.heroName}>{user?.name}</Text>
                {user?.is_verified && <VerifiedBadge />}
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                <Stars value={user?.rating_avg || 0} size={13} />
                <Text style={styles.heroSub}>({user?.rating_count || 0} تقييم)</Text>
              </View>
            </View>
            <TouchableOpacity
              testID="toggle-availability"
              onPress={async () => {
                try {
                  await api.put("/auth/me", { is_available: !user?.is_available });
                  refresh();
                } catch {}
              }}
              style={[
                styles.availability,
                { backgroundColor: user?.is_available ? COLORS.success : COLORS.textDisabled },
              ]}
            >
              <View
                style={[
                  styles.availabilityDot,
                  { alignSelf: user?.is_available ? "flex-start" : "flex-end" },
                ]}
              />
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: SPACING.sm }}>
            <Ionicons name="ellipse" size={8} color={user?.is_available ? "#4ADE80" : "#FBBF24"} />
            <Text style={styles.heroStatus}>{user?.is_available ? "متاح لاستقبال الطلبات" : "غير متاح حالياً"}</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard icon="document-text" color={COLORS.info} value={String(todayCount)} label="طلبات اليوم" />
          <StatCard icon="wallet" color={COLORS.gold} value={formatIQD(user?.wallet_balance || 0)} label="رصيد المحفظة" />
          <StatCard icon="star" color={COLORS.warning} value={(user?.rating_avg || 0).toFixed(1)} label="التقييم" />
        </View>

        {/* Subscription */}
        <View style={styles.subCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.subTitle}>الاشتراك الشهري</Text>
            <Text style={styles.subExpiry}>
              ينتهي في: {user?.subscription_expires ? new Date(user.subscription_expires).toLocaleDateString("ar-IQ") : "—"}
            </Text>
          </View>
          <Button
            testID="renew-sub"
            small
            variant="gold"
            label="تجديد"
            icon="refresh"
            onPress={() => router.push("/(technician)/wallet")}
          />
        </View>

        {/* Pending orders */}
        <View style={{ padding: SPACING.lg }}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>الطلبات الجديدة</Text>
            <Text style={styles.sectionCount}>{pending.length}</Text>
          </View>
          {pending.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={36} color={COLORS.textDisabled} />
              <Text style={styles.emptyText}>لا توجد طلبات جديدة الآن</Text>
            </View>
          ) : (
            pending.map((o) => (
              <View key={o.id} style={styles.orderCard} testID={`pending-${o.id}`}>
                <View style={styles.orderHead}>
                  <Text style={styles.orderCustomer}>{o.customer_name}</Text>
                  <Text style={styles.orderTime}>{timeAgo(o.created_at)}</Text>
                </View>
                <Text style={styles.orderDesc} numberOfLines={2}>{o.description}</Text>
                <View style={styles.orderAddr}>
                  <Ionicons name="location" size={14} color={COLORS.textSecondary} />
                  <Text style={styles.orderAddrText} numberOfLines={1}>{o.address}</Text>
                </View>
                <View style={styles.orderActions}>
                  <Button
                    testID={`reject-${o.id}`}
                    small
                    variant="secondary"
                    label="رفض"
                    onPress={() => act(o.id, "reject")}
                    style={{ flex: 1 }}
                  />
                  <Button
                    testID={`accept-${o.id}`}
                    small
                    variant="primary"
                    label="قبول"
                    icon="checkmark"
                    onPress={() => act(o.id, "accept")}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ))
          )}
        </View>

        {/* Recent activity */}
        <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl }}>
          <Text style={styles.sectionTitle}>النشاط الأخير</Text>
          {orders.filter((o) => o.status !== "pending").slice(0, 5).map((o) => {
            const st = orderStatusAr(o.status);
            return (
              <TouchableOpacity key={o.id} onPress={() => router.push(`/order/${o.id}`)} style={styles.activity}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.activityName}>{o.customer_name}</Text>
                  <Text style={styles.activityDesc} numberOfLines={1}>{o.description}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: st.color + "20" }]}>
                  <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ icon, value, label, color }: any) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconBox, { backgroundColor: color + "20" }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: COLORS.primary, padding: SPACING.lg, paddingBottom: SPACING.xl },
  heroInner: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  heroHello: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.goldLight },
  heroName: { fontFamily: FONTS.h2, fontSize: 18, color: COLORS.textInverse },
  heroSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.goldLight },
  heroStatus: { fontFamily: FONTS.bodyMedium, color: COLORS.textInverse, fontSize: 12, opacity: 0.9 },
  availability: { width: 44, height: 26, borderRadius: 13, padding: 3, justifyContent: "center" },
  availabilityDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  statsRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.lg,
    marginTop: -SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "flex-start",
    ...SHADOWS.md,
  },
  statIconBox: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { fontFamily: FONTS.h3, fontSize: 16, color: COLORS.textPrimary },
  statLabel: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  subCard: {
    marginHorizontal: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  subTitle: { fontFamily: FONTS.bodyBold, color: COLORS.gold, fontSize: 14 },
  subExpiry: { fontFamily: FONTS.body, color: COLORS.goldLight, fontSize: 12, marginTop: 2 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: SPACING.md },
  sectionTitle: { fontFamily: FONTS.h3, fontSize: 18, color: COLORS.textPrimary },
  sectionCount: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.textInverse,
    backgroundColor: COLORS.primary,
    minWidth: 24,
    textAlign: "center",
    paddingHorizontal: 8,
    borderRadius: 999,
    fontSize: 12,
  },
  orderCard: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  orderHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderCustomer: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary },
  orderTime: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary },
  orderDesc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textPrimary, marginTop: 6 },
  orderAddr: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  orderAddrText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, flex: 1 },
  orderActions: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.md },
  empty: { alignItems: "center", paddingVertical: 36, gap: 10 },
  emptyText: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 14 },
  activity: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.sm,
  },
  activityName: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.textPrimary },
  activityDesc: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  badgeText: { fontFamily: FONTS.bodyBold, fontSize: 11 },
});
