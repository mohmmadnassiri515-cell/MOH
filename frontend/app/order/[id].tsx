import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Modal, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth, apiErrorMessage } from "../../src/auth";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Avatar, Button, Input, Stars } from "../../src/ui";
import { formatIQD, formatDate, orderStatusAr } from "../../src/utils";

type Order = {
  id: string;
  status: string;
  customer_id: string;
  customer_name: string;
  technician_id: string;
  technician_name: string;
  description: string;
  address: string;
  created_at: string;
  lat?: number;
  lng?: number;
};

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);

  // Rating modal
  const [showRate, setShowRate] = useState(false);
  const [quality, setQuality] = useState(5);
  const [price, setPrice] = useState(5);
  const [timing, setTiming] = useState(5);
  const [comment, setComment] = useState("");
  const [rated, setRated] = useState(false);

  // Receipt modal
  const [showReceipt, setShowReceipt] = useState(false);
  const [items, setItems] = useState<{ name: string; qty: string; price: string }[]>([
    { name: "", qty: "1", price: "" },
  ]);
  const [signature, setSignature] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders`);
      const found = data.find((o: Order) => o.id === id);
      setOrder(found || null);
      if (found) {
        try {
          const r = await api.get(`/receipts/order/${id}`);
          setReceipt(r.data);
        } catch {
          setReceipt(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function act(action: "accept" | "reject" | "complete" | "cancel") {
    try {
      setBusy(true);
      await api.post(`/orders/${id}/action`, { action });
      load();
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitRating() {
    try {
      setBusy(true);
      await api.post("/ratings", { order_id: id, quality, price, timing, comment });
      Alert.alert("شكراً لك", "تم إرسال تقييمك بنجاح");
      setShowRate(false);
      setRated(true);
      load();
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitReceipt() {
    try {
      const itms = items
        .filter((i) => i.name.trim() && Number(i.price) > 0)
        .map((i) => ({ name: i.name, qty: Number(i.qty) || 1, price: Number(i.price) }));
      if (itms.length === 0) {
        Alert.alert("تنبيه", "أضف قطعة واحدة على الأقل");
        return;
      }
      const total = itms.reduce((s, i) => s + i.qty * i.price, 0);
      setBusy(true);
      await api.post("/receipts", {
        order_id: id,
        items: itms,
        total,
        signature: signature ? `signed@${new Date().toISOString()}` : null,
      });
      setShowReceipt(false);
      Alert.alert("تم", "تم حفظ الوصل الرقمي");
      load();
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <ActivityIndicator color={COLORS.primary} />
      </SafeAreaView>
    );
  }
  if (!order) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center", alignItems: "center" }}>
        <Text>الطلب غير موجود</Text>
      </SafeAreaView>
    );
  }

  const isCustomer = user?.role === "customer";
  const isTech = user?.role === "technician";
  const st = orderStatusAr(order.status);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back} testID="order-back">
          <Ionicons name="chevron-forward" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>تفاصيل الطلب</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.md, paddingBottom: 120 }}>
        <View style={styles.statusCard}>
          <View style={[styles.statusPill, { backgroundColor: st.color + "20" }]}>
            <Text style={[styles.statusText, { color: st.color }]}>{st.label}</Text>
          </View>
          <Text style={styles.orderDate}>تم الإنشاء: {formatDate(order.created_at)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>{isCustomer ? "الفني" : "الزبون"}</Text>
          <View style={styles.person}>
            <Avatar name={isCustomer ? order.technician_name : order.customer_name} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={styles.personName}>
                {isCustomer ? order.technician_name : order.customer_name}
              </Text>
              <TouchableOpacity
                testID="chat-from-order"
                onPress={() => router.push(`/chat/${isCustomer ? order.technician_id : order.customer_id}`)}
                style={styles.chatBtn}
              >
                <Ionicons name="chatbubble" size={14} color={COLORS.primary} />
                <Text style={styles.chatBtnText}>محادثة</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>وصف المشكلة</Text>
          <Text style={styles.desc}>{order.description}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: SPACING.md }}>
            <Ionicons name="location" size={16} color={COLORS.textSecondary} />
            <Text style={styles.addr}>{order.address}</Text>
          </View>
        </View>

        {receipt && (
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>الوصل الرقمي</Text>
            {receipt.items.map((it: any, i: number) => (
              <View key={i} style={styles.receiptRow}>
                <Text style={styles.receiptName}>{it.name} × {it.qty}</Text>
                <Text style={styles.receiptPrice}>{formatIQD(it.price * it.qty)}</Text>
              </View>
            ))}
            <View style={styles.receiptTotal}>
              <Text style={styles.totalLabel}>الإجمالي</Text>
              <Text style={styles.totalValue}>{formatIQD(receipt.total)}</Text>
            </View>
            {receipt.signature && (
              <View style={styles.signedBox}>
                <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                <Text style={styles.signedText}>موقع رقمياً من قبل الزبون</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Action bar */}
      <View style={styles.actions}>
        {isTech && order.status === "pending" && (
          <>
            <Button testID="tech-reject" variant="secondary" label="رفض" onPress={() => act("reject")} loading={busy} style={{ flex: 1 }} />
            <Button testID="tech-accept" label="قبول" icon="checkmark" onPress={() => act("accept")} loading={busy} style={{ flex: 1 }} />
          </>
        )}
        {isTech && order.status === "accepted" && (
          <>
            <Button testID="make-receipt" variant="gold" icon="receipt" label="إنشاء وصل" onPress={() => setShowReceipt(true)} style={{ flex: 1 }} />
            <Button testID="tech-complete" label="إنهاء العمل" icon="checkmark-done" onPress={() => act("complete")} loading={busy} style={{ flex: 1 }} />
          </>
        )}
        {isCustomer && order.status === "pending" && (
          <Button testID="customer-cancel" variant="danger" label="إلغاء الطلب" onPress={() => act("cancel")} loading={busy} style={{ flex: 1 }} />
        )}
        {isCustomer && order.status === "completed" && !rated && (
          <Button testID="rate-order" variant="gold" icon="star" label="تقييم الخدمة" onPress={() => setShowRate(true)} style={{ flex: 1 }} />
        )}
      </View>

      {/* Rating modal */}
      <Modal visible={showRate} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, justifyContent: "flex-end" }}>
          <TouchableOpacity style={styles.modalBg} onPress={() => setShowRate(false)} activeOpacity={1} />
          <View style={styles.modal}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>قيّم هذه الخدمة</Text>
            <RatePicker label="جودة العمل" value={quality} onChange={setQuality} />
            <RatePicker label="السعر" value={price} onChange={setPrice} />
            <RatePicker label="الالتزام بالوقت" value={timing} onChange={setTiming} />
            <View style={{ marginTop: SPACING.md }}>
              <Input testID="rate-comment" value={comment} onChangeText={setComment} placeholder="تعليق (اختياري)" multiline />
            </View>
            <Button testID="submit-rate" label="إرسال التقييم" loading={busy} onPress={submitRating} style={{ marginTop: SPACING.md }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Receipt editor modal */}
      <Modal visible={showReceipt} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, justifyContent: "flex-end" }}>
          <TouchableOpacity style={styles.modalBg} onPress={() => setShowReceipt(false)} activeOpacity={1} />
          <View style={styles.modal}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>الوصل الرقمي</Text>
            <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={{ gap: SPACING.sm }}>
              {items.map((it, i) => (
                <View key={i} style={styles.itemRow}>
                  <Input
                    testID={`item-name-${i}`}
                    value={it.name}
                    onChangeText={(v: string) => setItems((xs) => xs.map((x, idx) => (idx === i ? { ...x, name: v } : x)))}
                    placeholder="اسم القطعة أو الخدمة"
                  />
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Input
                        testID={`item-qty-${i}`}
                        value={it.qty}
                        onChangeText={(v: string) => setItems((xs) => xs.map((x, idx) => (idx === i ? { ...x, qty: v } : x)))}
                        placeholder="الكمية"
                        keyboardType="number-pad"
                      />
                    </View>
                    <View style={{ flex: 2 }}>
                      <Input
                        testID={`item-price-${i}`}
                        value={it.price}
                        onChangeText={(v: string) => setItems((xs) => xs.map((x, idx) => (idx === i ? { ...x, price: v } : x)))}
                        placeholder="السعر (د.ع)"
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>
                </View>
              ))}
              <Button
                testID="add-item"
                small
                variant="secondary"
                icon="add"
                label="إضافة قطعة"
                onPress={() => setItems((x) => [...x, { name: "", qty: "1", price: "" }])}
              />
              <TouchableOpacity
                testID="sign-btn"
                onPress={() => setSignature((s) => !s)}
                style={[styles.signBox, signature && { borderColor: COLORS.success, backgroundColor: COLORS.success + "10" }]}
              >
                <Ionicons name={signature ? "checkmark-circle" : "create"} size={22} color={signature ? COLORS.success : COLORS.primary} />
                <Text style={styles.signText}>
                  {signature ? "تم التوقيع" : "اضغط لالتقاط التوقيع الرقمي"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
            <Button testID="submit-receipt" label="إرسال الوصل للزبون" loading={busy} onPress={submitReceipt} style={{ marginTop: SPACING.md }} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function RatePicker({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <View style={{ marginTop: SPACING.md }}>
      <Text style={styles.rateLabel}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Stars value={value} size={28} />
        <View style={{ flexDirection: "row", gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity
              key={n}
              testID={`rate-pick-${label}-${n}`}
              onPress={() => onChange(n)}
              style={[styles.rateDot, value >= n && { backgroundColor: COLORS.gold }]}
            >
              <Text style={[styles.rateNum, value >= n && { color: COLORS.primaryDark }]}>{n}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontFamily: FONTS.h3, color: COLORS.textPrimary, fontSize: 16 },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusPill: { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  statusText: { fontFamily: FONTS.bodyBold, fontSize: 13 },
  orderDate: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  card: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  sectionLabel: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  person: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  personName: { fontFamily: FONTS.bodyBold, fontSize: 15, color: COLORS.textPrimary },
  chatBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
  },
  chatBtnText: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.primary },
  desc: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary, lineHeight: 22 },
  addr: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  receiptRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  receiptName: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textPrimary },
  receiptPrice: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.textPrimary },
  receiptTotal: { flexDirection: "row", justifyContent: "space-between", marginTop: SPACING.md, paddingTop: 10, borderTopWidth: 2, borderTopColor: COLORS.primary },
  totalLabel: { fontFamily: FONTS.h3, color: COLORS.textPrimary, fontSize: 16 },
  totalValue: { fontFamily: FONTS.h2, color: COLORS.primary, fontSize: 20 },
  signedBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.md,
    padding: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.success + "15",
  },
  signedText: { fontFamily: FONTS.bodyMedium, color: COLORS.success, fontSize: 12 },
  actions: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: SPACING.md,
    flexDirection: "row",
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalBg: { flex: 1, backgroundColor: "rgba(15,23,42,0.5)" },
  modal: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "88%",
  },
  modalHandle: { width: 40, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: "center", marginBottom: SPACING.md },
  modalTitle: { fontFamily: FONTS.h2, color: COLORS.textPrimary, fontSize: 18 },
  rateLabel: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 14, marginBottom: 6 },
  rateDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  rateNum: { fontFamily: FONTS.bodyBold, fontSize: 12, color: COLORS.textSecondary },
  itemRow: { gap: 6, padding: SPACING.sm, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.md },
  signBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: SPACING.md,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm,
  },
  signText: { fontFamily: FONTS.bodyMedium, color: COLORS.textPrimary, fontSize: 13 },
});
