import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { orderStatusAr, timeAgo } from "../../src/utils";

type Order = {
  id: string;
  technician_id: string;
  technician_name: string;
  description: string;
  address: string;
  status: string;
  created_at: string;
};

export default function Orders() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>طلباتي</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.md }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={42} color={COLORS.textDisabled} />
              <Text style={styles.emptyText}>لا توجد طلبات بعد</Text>
              <Text style={styles.emptySub}>اطلب خدمة من الصفحة الرئيسية لتظهر هنا</Text>
            </View>
          }
          renderItem={({ item }) => {
            const st = orderStatusAr(item.status);
            return (
              <TouchableOpacity
                testID={`order-${item.id}`}
                onPress={() => router.push(`/order/${item.id}`)}
                style={styles.card}
              >
                <View style={styles.rowTop}>
                  <Text style={styles.techName}>{item.technician_name}</Text>
                  <View style={[styles.badge, { backgroundColor: st.color + "20" }]}>
                    <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
                  </View>
                </View>
                <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
                <View style={styles.rowBottom}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Ionicons name="location-outline" size={13} color={COLORS.textSecondary} />
                    <Text style={styles.sub} numberOfLines={1}>{item.address}</Text>
                  </View>
                  <Text style={styles.sub}>{timeAgo(item.created_at)}</Text>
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
  card: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  techName: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  badgeText: { fontFamily: FONTS.bodyBold, fontSize: 11 },
  desc: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textPrimary, marginTop: 6 },
  rowBottom: { flexDirection: "row", justifyContent: "space-between", marginTop: 10, alignItems: "center" },
  sub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, flex: 1 },
  empty: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.textPrimary },
  emptySub: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, textAlign: "center" },
});
