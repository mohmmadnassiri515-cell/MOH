import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";
import { Button } from "../../src/ui";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "قيد المراجعة", color: COLORS.accent },
  processing: { label: "تم التجهيز", color: "#3B82F6" },
  shipping: { label: "قيد التوصيل", color: "#8B5CF6" },
  delivered: { label: "تم التوصيل", color: COLORS.success },
  cancelled: { label: "ملغي", color: COLORS.destructive },
};

export default function OrderDetail() {
  const { id, success } = useLocalSearchParams<{ id: string; success?: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/orders/${id}`);
        setOrder(data);
      } catch {}
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <SafeAreaView style={styles.c}><ActivityIndicator color={COLORS.primary} style={{ marginTop: 100 }} /></SafeAreaView>;
  if (!order) return <SafeAreaView style={styles.c}><Text style={styles.empty}>الطلب غير موجود</Text></SafeAreaView>;

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace("/(tabs)" as any)} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>تفاصيل الطلب</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
        {success === "1" && (
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle" size={60} color={COLORS.success} />
            <Text style={styles.successTitle}>🎉 تم تأكيد طلبك!</Text>
            <Text style={styles.successSub}>سنقوم بتجهيز طلبك وتوصيله إليك قريباً</Text>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
            <View style={[styles.status, { backgroundColor: STATUS_LABELS[order.status].color }]}>
              <Text style={styles.statusText}>{STATUS_LABELS[order.status].label}</Text>
            </View>
          </View>
          <Text style={styles.date}>{new Date(order.created_at).toLocaleString("ar-IQ")}</Text>
        </View>

        <Text style={styles.section}>المنتجات</Text>
        <View style={styles.card}>
          {order.items.map((it: any, idx: number) => (
            <View key={idx} style={styles.itemRow}>
              <Image source={{ uri: it.image }} style={styles.itemImg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName} numberOfLines={2}>{it.name}</Text>
                <Text style={styles.itemQty}>الكمية: {it.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>{(it.price * it.quantity).toFixed(2)} $</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>عنوان التوصيل</Text>
        <View style={styles.card}>
          <Text style={styles.addrName}>{order.address.full_name} - {order.address.phone}</Text>
          <Text style={styles.addrDetail}>{order.address.governorate} - {order.address.city}</Text>
          <Text style={styles.addrDetail}>📍 {order.address.landmark}</Text>
        </View>

        <Text style={styles.section}>ملخص الفاتورة</Text>
        <View style={styles.card}>
          <View style={styles.row}><Text>المجموع الفرعي</Text><Text>{order.subtotal.toFixed(2)} $</Text></View>
          {order.discount > 0 && <View style={styles.row}><Text>الخصم ({order.coupon_code})</Text><Text style={{ color: COLORS.success }}>- {order.discount.toFixed(2)} $</Text></View>}
          <View style={styles.row}><Text>الشحن</Text><Text>{order.shipping === 0 ? "مجاني" : `${order.shipping.toFixed(2)} $`}</Text></View>
          <View style={[styles.row, { borderTopWidth: 1, borderColor: COLORS.border, paddingTop: 10, marginTop: 6 }]}>
            <Text style={styles.total}>الإجمالي</Text>
            <Text style={styles.totalVal}>{order.total.toFixed(2)} $</Text>
          </View>
          <Text style={styles.payment}>طريقة الدفع: الدفع عند الاستلام</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  successBox: { alignItems: "center", backgroundColor: "#fff", padding: SPACING.lg, borderRadius: RADIUS.xl, marginBottom: SPACING.md, borderWidth: 2, borderColor: COLORS.success },
  successTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, marginTop: 8 },
  successSub: { color: COLORS.textSecondary, marginTop: 4, textAlign: "center" },
  card: { backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.xl, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  rowBetween: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.primary, letterSpacing: 0.5 },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  statusText: { color: "#fff", fontSize: FONTS.size.xs, fontWeight: "700" },
  date: { color: COLORS.textSecondary, marginTop: 4, textAlign: "right" },
  section: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginBottom: 8 },
  itemRow: { flexDirection: "row-reverse", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: COLORS.border },
  itemImg: { width: 60, height: 60, borderRadius: RADIUS.lg, backgroundColor: COLORS.secondary },
  itemName: { fontSize: FONTS.size.md, fontWeight: "700", color: COLORS.textPrimary, textAlign: "right" },
  itemQty: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right" },
  itemPrice: { fontSize: FONTS.size.md, fontWeight: "800", color: COLORS.primary },
  addrName: { fontSize: FONTS.size.md, fontWeight: "800", color: COLORS.textPrimary, textAlign: "right" },
  addrDetail: { color: COLORS.textSecondary, marginTop: 2, textAlign: "right" },
  row: { flexDirection: "row-reverse", justifyContent: "space-between", paddingVertical: 4 },
  total: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary },
  totalVal: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.primary },
  payment: { color: COLORS.textSecondary, marginTop: 10, textAlign: "right", fontWeight: "600" },
  empty: { textAlign: "center", marginTop: 40, color: COLORS.textSecondary },
});
