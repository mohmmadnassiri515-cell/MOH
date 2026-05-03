import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../src/theme";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "قيد المراجعة", color: COLORS.accent },
  processing: { label: "تم التجهيز", color: "#3B82F6" },
  shipping: { label: "قيد التوصيل", color: "#8B5CF6" },
  delivered: { label: "تم التوصيل", color: COLORS.success },
  cancelled: { label: "ملغي", color: COLORS.destructive },
};

export default function Orders() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/orders");
        setOrders(data);
      } catch {}
      setLoading(false);
    })();
  }, []));

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>طلباتي</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="receipt-outline" size={80} color={COLORS.secondary} />
          <Text style={styles.emptyTxt}>لا توجد طلبات بعد</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: SPACING.md }}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.order} onPress={() => router.push(`/order/${item.id}` as any)}>
              <View style={styles.orderHead}>
                <Text style={styles.orderId}>#{item.id.slice(0, 8).toUpperCase()}</Text>
                <View style={[styles.status, { backgroundColor: STATUS_LABELS[item.status].color }]}>
                  <Text style={styles.statusText}>{STATUS_LABELS[item.status].label}</Text>
                </View>
              </View>
              <Text style={styles.orderDate}>{new Date(item.created_at).toLocaleDateString("ar-IQ")}</Text>
              <View style={styles.orderFoot}>
                <Text style={styles.orderCount}>{item.items.length} منتج</Text>
                <Text style={styles.orderTotal}>{item.total.toFixed(2)} $</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyTxt: { color: COLORS.textSecondary, marginTop: 10, fontSize: FONTS.size.md },
  order: {
    backgroundColor: "#fff", borderRadius: RADIUS.xl, padding: SPACING.md,
    marginBottom: 10, borderWidth: 1, borderColor: COLORS.border,
  },
  orderHead: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontSize: FONTS.size.md, fontWeight: "900", color: COLORS.primary, letterSpacing: 0.5 },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  statusText: { color: "#fff", fontSize: FONTS.size.xs, fontWeight: "700" },
  orderDate: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right", marginTop: 4 },
  orderFoot: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginTop: 8 },
  orderCount: { color: COLORS.textSecondary },
  orderTotal: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.primary },
});
