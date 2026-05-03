import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { Button } from "../src/ui";
import { COLORS, FONTS, RADIUS, SPACING } from "../src/theme";
import { useCart } from "../src/CartContext";

export default function Checkout() {
  const router = useRouter();
  const params = useLocalSearchParams<{ coupon?: string }>();
  const { items, subtotal, clear } = useCart();
  const [addrs, setAddrs] = useState<any[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [placing, setPlacing] = useState(false);
  const [discount, setDiscount] = useState(0);

  useFocusEffect(useCallback(() => {
    (async () => {
      const { data } = await api.get("/addresses");
      setAddrs(data);
      const d = data.find((a: any) => a.is_default) || data[0];
      if (d) setSelected(d.id);
      if (params.coupon) {
        try {
          const r = await api.post("/coupons/validate", { code: params.coupon, subtotal });
          setDiscount(r.data.discount);
        } catch {}
      }
    })();
  }, []));

  const shipping = subtotal >= 50 || subtotal === 0 ? 0 : 5;
  const total = Math.max(0, subtotal - discount + shipping);

  const placeOrder = async () => {
    if (!selected) { Alert.alert("تنبيه", "يرجى اختيار عنوان"); return; }
    setPlacing(true);
    try {
      const { data } = await api.post("/orders/checkout", {
        items: items.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
        address_id: selected,
        coupon_code: params.coupon || null,
      });
      await clear();
      router.replace({ pathname: "/order/[id]", params: { id: data.id, success: "1" } } as any);
    } catch (e: any) {
      Alert.alert("خطأ", e.response?.data?.detail || "فشل تأكيد الطلب");
    }
    setPlacing(false);
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>إتمام الطلب</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: 120 }}>
        <Text style={styles.sectionTitle}>عنوان التوصيل</Text>
        {addrs.length === 0 ? (
          <View style={styles.noAddr}>
            <Text style={styles.empty}>لا توجد عناوين</Text>
            <Button title="+ إضافة عنوان" onPress={() => router.push("/addresses" as any)} small />
          </View>
        ) : (
          addrs.map(a => (
            <TouchableOpacity key={a.id} style={[styles.addr, selected === a.id && styles.addrSel]} onPress={() => setSelected(a.id)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.addrName}>{a.full_name} - {a.phone}</Text>
                <Text style={styles.addrDetail}>{a.governorate} - {a.city}</Text>
                <Text style={styles.addrDetail}>📍 {a.landmark}</Text>
              </View>
              <View style={[styles.radio, selected === a.id && styles.radioSel]}>
                {selected === a.id && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          ))
        )}

        <Text style={styles.sectionTitle}>طريقة الدفع</Text>
        <View style={[styles.payment, { backgroundColor: COLORS.primary }]}>
          <Ionicons name="cash" size={24} color="#fff" />
          <Text style={styles.paymentText}>الدفع عند الاستلام (COD)</Text>
          <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />
        </View>

        <Text style={styles.sectionTitle}>ملخص الطلب</Text>
        <View style={styles.summary}>
          <View style={styles.row}><Text style={styles.label}>عدد المنتجات</Text><Text style={styles.value}>{items.length}</Text></View>
          <View style={styles.row}><Text style={styles.label}>المجموع</Text><Text style={styles.value}>{subtotal.toFixed(2)} $</Text></View>
          {discount > 0 && <View style={styles.row}><Text style={styles.label}>الخصم</Text><Text style={[styles.value, { color: COLORS.success }]}>- {discount.toFixed(2)} $</Text></View>}
          <View style={styles.row}><Text style={styles.label}>الشحن</Text><Text style={styles.value}>{shipping === 0 ? "مجاني" : `${shipping.toFixed(2)} $`}</Text></View>
          <View style={[styles.row, { borderTopWidth: 1, borderColor: COLORS.border, paddingTop: 10, marginTop: 6 }]}>
            <Text style={styles.totalLabel}>الإجمالي</Text>
            <Text style={styles.totalValue}>{total.toFixed(2)} $</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="تأكيد الطلب" onPress={placeOrder} loading={placing} testID="place-order-btn" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  sectionTitle: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginTop: SPACING.md, marginBottom: SPACING.sm },
  addr: {
    flexDirection: "row-reverse", backgroundColor: "#fff", borderRadius: RADIUS.xl,
    padding: SPACING.md, marginBottom: 8, gap: 10, alignItems: "center",
    borderWidth: 2, borderColor: COLORS.border,
  },
  addrSel: { borderColor: COLORS.primary, backgroundColor: "#FFF5F5" },
  addrName: { fontSize: FONTS.size.md, fontWeight: "800", color: COLORS.textPrimary, textAlign: "right" },
  addrDetail: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right", marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: COLORS.border, alignItems: "center", justifyContent: "center" },
  radioSel: { borderColor: COLORS.primary },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  payment: { flexDirection: "row-reverse", alignItems: "center", gap: 10, padding: SPACING.md, borderRadius: RADIUS.xl },
  paymentText: { flex: 1, color: "#fff", fontSize: FONTS.size.md, fontWeight: "700", textAlign: "right" },
  summary: { backgroundColor: "#fff", borderRadius: RADIUS.xl, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  label: { fontSize: FONTS.size.md, color: COLORS.textSecondary },
  value: { fontSize: FONTS.size.md, fontWeight: "600", color: COLORS.textPrimary },
  totalLabel: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary },
  totalValue: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.primary },
  noAddr: { alignItems: "center", gap: 10, padding: 20 },
  empty: { color: COLORS.textSecondary },
  footer: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#fff", padding: SPACING.md, borderTopWidth: 1, borderColor: COLORS.border },
});
