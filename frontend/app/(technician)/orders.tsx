import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { orderStatusAr, timeAgo } from "../../src/utils";

type Order = { id: string; customer_name: string; description: string; address: string; status: string; created_at: string };

export default function TechOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"all" | "active" | "completed">("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<Order[]>("/orders");
      setOrders(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = orders.filter((o) => {
    if (tab === "all") return true;
    if (tab === "active") return ["pending", "accepted"].includes(o.status);
    if (tab === "completed") return o.status === "completed";
    return true;
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>الطلبات</Text>
      </View>
      <View style={styles.tabs}>
        {[
          { k: "all", l: "الكل" },
          { k: "active", l: "نشطة" },
          { k: "completed", l: "مكتملة" },
        ].map((t) => (
          <TouchableOpacity
            key={t.k}
            testID={`tab-${t.k}`}
            onPress={() => setTab(t.k as any)}
            style={[styles.tab, tab === t.k && { backgroundColor: COLORS.primary }]}
          >
            <Text style={[styles.tabText, tab === t.k && { color: COLORS.textInverse }]}>{t.l}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.sm }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          ListEmptyComponent={<Text style={styles.empty}>لا توجد طلبات</Text>}
          renderItem={({ item }) => {
            const st = orderStatusAr(item.status);
            return (
              <TouchableOpacity testID={`o-${item.id}`} style={styles.card} onPress={() => router.push(`/order/${item.id}`)}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={styles.name}>{item.customer_name}</Text>
                    <View style={[styles.badge, { backgroundColor: st.color + "20" }]}>
                      <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
                    </View>
                  </View>
                  <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
                  <View style={styles.row}>
                    <View style={{ flexDirection: "row", gap: 4, alignItems: "center", flex: 1 }}>
                      <Ionicons name="location-outline" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.sub} numberOfLines={1}>{item.address}</Text>
                    </View>
                    <Text style={styles.sub}>{timeAgo(item.created_at)}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: SPACING.lg },
  title: { fontFamily: FONTS.h1, fontSize: 26, color: COLORS.textPrimary },
  tabs: { flexDirection: "row", gap: SPACING.sm, paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
  },
  tabText: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.primary },
  card: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  name: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary },
  desc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textPrimary, marginTop: 6 },
  row: { flexDirection: "row", alignItems: "center", marginTop: 10, gap: 8 },
  sub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  badgeText: { fontFamily: FONTS.bodyBold, fontSize: 11 },
  empty: { fontFamily: FONTS.body, color: COLORS.textSecondary, textAlign: "center", marginTop: 40 },
});
