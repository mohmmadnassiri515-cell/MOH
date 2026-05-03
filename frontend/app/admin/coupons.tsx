import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, Alert, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { Button, Input } from "../../src/ui";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

export default function AdminCoupons() {
  const router = useRouter();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: "", discount_value: "", min_order: "0", max_uses: "0", discount_type: "percent" as "percent" | "fixed" });

  const load = async () => {
    const { data } = await api.get("/admin/coupons");
    setCoupons(data);
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  const save = async () => {
    if (!form.code || !form.discount_value) { Alert.alert("تنبيه", "الكود وقيمة الخصم مطلوبة"); return; }
    try {
      await api.post("/admin/coupons", {
        code: form.code.toUpperCase().trim(),
        discount_type: form.discount_type,
        discount_value: parseFloat(form.discount_value),
        min_order: parseFloat(form.min_order) || 0,
        max_uses: parseInt(form.max_uses) || 0,
        active: true,
      });
      setOpen(false);
      setForm({ code: "", discount_value: "", min_order: "0", max_uses: "0", discount_type: "percent" });
      load();
    } catch {
      Alert.alert("خطأ", "فشل الحفظ");
    }
  };

  const remove = (id: string) => {
    Alert.alert("حذف", "هل أنتِ متأكدة؟", [
      { text: "إلغاء" },
      { text: "حذف", style: "destructive", onPress: async () => { await api.delete(`/admin/coupons/${id}`); load(); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>إدارة الكوبونات</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setOpen(true)} testID="add-coupon">
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={coupons}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: SPACING.md }}
        renderItem={({ item }) => (
          <View style={styles.coupon}>
            <View style={{ flex: 1 }}>
              <Text style={styles.code}>{item.code}</Text>
              <Text style={styles.detail}>
                {item.discount_type === "percent" ? `${item.discount_value}%` : `${item.discount_value} $`} • الحد الأدنى {item.min_order} $
              </Text>
              <Text style={styles.detail}>الاستخدامات: {item.used_count}/{item.max_uses || "∞"}</Text>
            </View>
            <View style={[styles.status, { backgroundColor: item.active ? COLORS.success : COLORS.textMuted }]}>
              <Text style={styles.statusText}>{item.active ? "فعال" : "متوقف"}</Text>
            </View>
            <TouchableOpacity onPress={() => remove(item.id)} style={{ padding: 8 }}>
              <Ionicons name="trash-outline" size={20} color={COLORS.destructive} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>لا توجد كوبونات</Text>}
      />

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>كوبون جديد</Text>
            <Input label="الكود" value={form.code} onChangeText={(v: string) => setForm({ ...form, code: v.toUpperCase() })} placeholder="SUMMER10" />
            <View style={{ flexDirection: "row-reverse", gap: 10 }}>
              <TouchableOpacity
                style={[styles.typeBtn, form.discount_type === "percent" && styles.typeBtnAct]}
                onPress={() => setForm({ ...form, discount_type: "percent" })}
              >
                <Text style={[styles.typeBtnText, form.discount_type === "percent" && { color: "#fff" }]}>نسبة %</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeBtn, form.discount_type === "fixed" && styles.typeBtnAct]}
                onPress={() => setForm({ ...form, discount_type: "fixed" })}
              >
                <Text style={[styles.typeBtnText, form.discount_type === "fixed" && { color: "#fff" }]}>مبلغ ثابت $</Text>
              </TouchableOpacity>
            </View>
            <View style={{ marginTop: SPACING.md }}>
              <Input label={form.discount_type === "percent" ? "نسبة الخصم %" : "قيمة الخصم $"} value={form.discount_value} onChangeText={(v: string) => setForm({ ...form, discount_value: v })} keyboardType="numeric" />
              <Input label="الحد الأدنى للطلب $" value={form.min_order} onChangeText={(v: string) => setForm({ ...form, min_order: v })} keyboardType="numeric" />
              <Input label="الحد الأقصى للاستخدامات (0 = لا محدود)" value={form.max_uses} onChangeText={(v: string) => setForm({ ...form, max_uses: v })} keyboardType="numeric" />
            </View>
            <View style={{ flexDirection: "row-reverse", gap: 10 }}>
              <Button title="حفظ" onPress={save} style={{ flex: 1 }} testID="save-coupon" />
              <Button title="إلغاء" onPress={() => setOpen(false)} variant="outline" style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  coupon: { flexDirection: "row-reverse", backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.xl, marginBottom: 10, alignItems: "center", gap: 10, borderWidth: 1, borderColor: COLORS.border },
  code: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.primary, letterSpacing: 1, textAlign: "right" },
  detail: { color: COLORS.textSecondary, fontSize: FONTS.size.sm, textAlign: "right", marginTop: 2 },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  statusText: { color: "#fff", fontSize: FONTS.size.xs, fontWeight: "700" },
  empty: { textAlign: "center", color: COLORS.textSecondary, marginTop: 40 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalBox: { backgroundColor: COLORS.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.md, maxHeight: "90%" },
  modalTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginBottom: SPACING.md },
  typeBtn: { flex: 1, padding: 12, backgroundColor: "#fff", borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, alignItems: "center" },
  typeBtnAct: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  typeBtnText: { color: COLORS.textPrimary, fontWeight: "700" },
});
