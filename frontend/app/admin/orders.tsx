import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

const STATUS_OPTS = [
  { k: "pending", l: "قيد المراجعة", c: COLORS.accent },
  { k: "processing", l: "تم التجهيز", c: "#3B82F6" },
  { k: "shipping", l: "قيد التوصيل", c: "#8B5CF6" },
  { k: "delivered", l: "تم التوصيل", c: COLORS.success },
  { k: "cancelled", l: "ملغي", c: COLORS.destructive },
];

export default function AdminOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [filter, setFilter] = useState<string | null>(null);

  const load = async () => {
    const { data } = await api.get("/admin/orders", { params: filter ? { status: filter } : {} });
    setOrders(data);
  };
  useFocusEffect(useCallback(() => { load(); }, [filter]));

  const updateStatus = async (status: string) => {
    await api.put(`/admin/orders/${editing.id}/status`, { status });
    setEditing(null);
    load();
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>إدارة الطلبات</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        <TouchableOpacity style={[styles.chip, !filter && styles.chipAct]} onPress={() => setFilter(null)}>
          <Text style={[styles.chipText, !filter && { color: "#fff" }]}>الكل</Text>
        </TouchableOpacity>
        {STATUS_OPTS.map(s => (
          <TouchableOpacity key={s.k} style={[styles.chip, filter === s.k && { backgroundColor: s.c }]} onPress={() => setFilter(s.k)}>
            <Text style={[styles.chipText, filter === s.k && { color: "#fff" }]}>{s.l}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={orders}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: SPACING.md }}
        renderItem={({ item }) => {
          const s = STATUS_OPTS.find(x => x.k === item.status);
          return (
            <TouchableOpacity style={styles.order} onPress={() => router.push(`/order/${item.id}` as any)}>
              <View style={styles.orderTop}>
                <Text style={styles.orderId}>#{item.id.slice(0, 8).toUpperCase()}</Text>
                <TouchableOpacity onPress={() => setEditing(item)} style={[styles.status, { backgroundColor: s?.c }]}>
                  <Text style={styles.statusText}>{s?.l}</Text>
                  <Ionicons name="chevron-down" size={14} color="#fff" />
                </TouchableOpacity>
              </View>
              <Text style={styles.email}>{item.user_email}</Text>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleString("ar-IQ")}</Text>
              <View style={styles.orderBot}>
                <Text style={styles.count}>{item.items.length} منتج</Text>
                <Text style={styles.total}>{item.total.toFixed(2)} $</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>لا توجد طلبات</Text>}
      />

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <TouchableOpacity style={styles.modalBg} onPress={() => setEditing(null)}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>تغيير الحالة</Text>
            {STATUS_OPTS.map(s => (
              <TouchableOpacity key={s.k} style={styles.statusOpt} onPress={() => updateStatus(s.k)}>
                <View style={[styles.dot, { backgroundColor: s.c }]} />
                <Text style={styles.optText}>{s.l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  filters: { paddingHorizontal: SPACING.md, gap: 8, flexDirection: "row-reverse" },
  chip: { paddingVertical: 8, paddingHorizontal: 14, backgroundColor: "#fff", borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, marginHorizontal: 4 },
  chipAct: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontWeight: "700", color: COLORS.textPrimary, fontSize: FONTS.size.sm },
  order: { backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.xl, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  orderTop: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "900", color: COLORS.primary, fontSize: FONTS.size.md },
  status: { flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: RADIUS.pill },
  statusText: { color: "#fff", fontSize: FONTS.size.xs, fontWeight: "700" },
  email: { color: COLORS.textSecondary, marginTop: 4, textAlign: "right" },
  date: { color: COLORS.textMuted, fontSize: FONTS.size.xs, textAlign: "right" },
  orderBot: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  count: { color: COLORS.textSecondary },
  total: { fontWeight: "900", color: COLORS.primary, fontSize: FONTS.size.lg },
  empty: { textAlign: "center", marginTop: 40, color: COLORS.textSecondary },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", padding: SPACING.lg },
  modalBox: { backgroundColor: "#fff", borderRadius: RADIUS.xl, padding: SPACING.md },
  modalTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginBottom: SPACING.md },
  statusOpt: { flexDirection: "row-reverse", alignItems: "center", gap: 10, padding: 12, borderRadius: RADIUS.lg },
  dot: { width: 14, height: 14, borderRadius: 7 },
  optText: { fontSize: FONTS.size.md, fontWeight: "600", color: COLORS.textPrimary },
});
