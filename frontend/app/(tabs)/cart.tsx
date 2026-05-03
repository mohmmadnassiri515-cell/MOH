import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCart } from "../../src/CartContext";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";
import { Button, Input } from "../../src/ui";
import { api } from "../../src/api";

export default function Cart() {
  const { items, updateQty, removeItem, subtotal, clear } = useCart();
  const router = useRouter();
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const shipping = subtotal >= 50 || subtotal === 0 ? 0 : 5;
  const total = Math.max(0, subtotal - discount + shipping);

  const applyCoupon = async () => {
    if (!coupon) return;
    setCouponLoading(true); setCouponError("");
    try {
      const { data } = await api.post("/coupons/validate", { code: coupon, subtotal });
      setDiscount(data.discount);
    } catch (e: any) {
      setDiscount(0);
      setCouponError(typeof e.response?.data?.detail === "string" ? e.response.data.detail : "كوبون غير صالح");
    } finally { setCouponLoading(false); }
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.c}>
        <View style={styles.empty}>
          <Ionicons name="bag-outline" size={90} color={COLORS.secondary} />
          <Text style={styles.emptyTitle}>سلتك فارغة</Text>
          <Text style={styles.emptySub}>ابدئي التسوق الآن واكتشفي مجموعتنا الرائعة</Text>
          <Button title="ابدأي التسوق" onPress={() => router.push("/(tabs)" as any)} style={{ marginTop: 20 }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>سلة التسوق</Text>
        <TouchableOpacity onPress={() => { clear(); setDiscount(0); setCoupon(""); }}>
          <Text style={styles.clear}>تفريغ</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: SPACING.md, paddingBottom: 100 }}>
        {items.map(item => (
          <View key={item.product_id} style={styles.item} testID={`cart-item-${item.product_id}`}>
            <Image source={{ uri: item.image }} style={styles.itemImg} />
            <View style={styles.itemInfo}>
              <Text numberOfLines={2} style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemPrice}>{item.price.toFixed(2)} $</Text>
              <View style={styles.qtyRow}>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQty(item.product_id, item.quantity + 1)}>
                  <Ionicons name="add" size={18} color={COLORS.primary} />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQty(item.product_id, item.quantity - 1)}>
                  <Ionicons name="remove" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity style={styles.removeBtn} onPress={() => removeItem(item.product_id)}>
              <Ionicons name="trash-outline" size={20} color={COLORS.destructive} />
            </TouchableOpacity>
          </View>
        ))}

        {/* Coupon */}
        <View style={styles.couponBox}>
          <Text style={styles.couponLabel}>كوبون خصم</Text>
          <View style={styles.couponRow}>
            <View style={{ flex: 1 }}>
              <Input value={coupon} onChangeText={setCoupon} placeholder="أدخلي الكوبون" testID="cart-coupon" />
            </View>
            <Button title="تطبيق" onPress={applyCoupon} loading={couponLoading} small style={{ marginBottom: SPACING.md, height: 48 }} testID="apply-coupon" />
          </View>
          {couponError ? <Text style={styles.err}>{couponError}</Text> : null}
          {discount > 0 ? <Text style={styles.success}>✓ تم تطبيق الخصم: {discount.toFixed(2)} $</Text> : null}
        </View>

        {/* Summary */}
        <View style={styles.summary}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>المجموع الفرعي</Text>
            <Text style={styles.summaryValue}>{subtotal.toFixed(2)} $</Text>
          </View>
          {discount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>الخصم</Text>
              <Text style={[styles.summaryValue, { color: COLORS.success }]}>- {discount.toFixed(2)} $</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>الشحن</Text>
            <Text style={styles.summaryValue}>{shipping === 0 ? "مجاني" : `${shipping.toFixed(2)} $`}</Text>
          </View>
          <View style={[styles.summaryRow, { borderTopWidth: 1, borderColor: COLORS.border, paddingTop: 10, marginTop: 6 }]}>
            <Text style={styles.totalLabel}>الإجمالي</Text>
            <Text style={styles.totalValue}>{total.toFixed(2)} $</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={`إتمام الشراء • ${total.toFixed(2)} $`}
          onPress={() => router.push({ pathname: "/checkout", params: { coupon: discount > 0 ? coupon : "" } } as any)}
          testID="checkout-btn"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", padding: SPACING.md },
  title: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary },
  clear: { color: COLORS.destructive, fontWeight: "700" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: SPACING.xl },
  emptyTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, marginTop: SPACING.md },
  emptySub: { fontSize: FONTS.size.md, color: COLORS.textSecondary, textAlign: "center", marginTop: 6 },
  item: {
    flexDirection: "row-reverse", backgroundColor: "#fff", borderRadius: RADIUS.xl,
    padding: 10, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  itemImg: { width: 80, height: 80, borderRadius: RADIUS.lg, backgroundColor: COLORS.secondary },
  itemInfo: { flex: 1, paddingHorizontal: 10 },
  itemName: { fontSize: FONTS.size.md, fontWeight: "700", color: COLORS.textPrimary, textAlign: "right" },
  itemPrice: { fontSize: FONTS.size.md, color: COLORS.primary, fontWeight: "800", marginTop: 4, textAlign: "right" },
  qtyRow: { flexDirection: "row-reverse", alignItems: "center", gap: 10, marginTop: 6 },
  qtyBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center",
  },
  qtyText: { fontSize: FONTS.size.md, fontWeight: "700", color: COLORS.textPrimary, minWidth: 24, textAlign: "center" },
  removeBtn: { justifyContent: "center", padding: 6 },
  couponBox: { backgroundColor: "#fff", borderRadius: RADIUS.xl, padding: SPACING.md, marginTop: 10, borderWidth: 1, borderColor: COLORS.border },
  couponLabel: { fontSize: FONTS.size.md, fontWeight: "700", color: COLORS.textPrimary, textAlign: "right", marginBottom: 8 },
  couponRow: { flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  err: { color: COLORS.destructive, fontSize: FONTS.size.sm, textAlign: "right" },
  success: { color: COLORS.success, fontSize: FONTS.size.sm, textAlign: "right", fontWeight: "700" },
  summary: { backgroundColor: "#fff", borderRadius: RADIUS.xl, padding: SPACING.md, marginTop: 10, borderWidth: 1, borderColor: COLORS.border },
  summaryRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", paddingVertical: 6 },
  summaryLabel: { fontSize: FONTS.size.md, color: COLORS.textSecondary },
  summaryValue: { fontSize: FONTS.size.md, fontWeight: "600", color: COLORS.textPrimary },
  totalLabel: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary },
  totalValue: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.primary },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: "#fff", padding: SPACING.md,
    borderTopWidth: 1, borderColor: COLORS.border,
  },
});
