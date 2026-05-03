import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { Button, Input } from "../../src/ui";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

export default function ProductForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [cats, setCats] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: "", description: "", usage: "", brand: "رونق",
    category_id: "", images: "", price: "", discount_price: "", stock: "0",
    is_best_seller: false, is_new: false, is_rawnaq_exclusive: false,
  });
  const [saving, setSaving] = useState(false);
  const [showCats, setShowCats] = useState(false);

  useEffect(() => {
    api.get("/categories").then(r => setCats(r.data));
    if (id) api.get(`/products/${id}`).then(r => {
      const p = r.data;
      setForm({
        name: p.name, description: p.description || "", usage: p.usage || "",
        brand: p.brand || "رونق", category_id: p.category_id,
        images: (p.images || []).join("\n"), price: String(p.price),
        discount_price: p.discount_price ? String(p.discount_price) : "",
        stock: String(p.stock), is_best_seller: p.is_best_seller,
        is_new: p.is_new, is_rawnaq_exclusive: p.is_rawnaq_exclusive,
      });
    });
  }, [id]);

  const save = async () => {
    if (!form.name || !form.category_id || !form.price) {
      Alert.alert("تنبيه", "الاسم والفئة والسعر مطلوبة");
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: form.name,
        description: form.description,
        usage: form.usage,
        brand: form.brand,
        category_id: form.category_id,
        images: form.images.split("\n").map(s => s.trim()).filter(Boolean),
        price: parseFloat(form.price),
        discount_price: form.discount_price ? parseFloat(form.discount_price) : null,
        stock: parseInt(form.stock) || 0,
        is_best_seller: form.is_best_seller,
        is_new: form.is_new,
        is_rawnaq_exclusive: form.is_rawnaq_exclusive,
      };
      if (id) await api.put(`/admin/products/${id}`, body);
      else await api.post("/admin/products", body);
      router.back();
    } catch (e: any) {
      Alert.alert("خطأ", "فشل الحفظ");
    }
    setSaving(false);
  };

  const selectedCat = cats.find(c => c.id === form.category_id);

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>{id ? "تعديل منتج" : "منتج جديد"}</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: SPACING.md }} keyboardShouldPersistTaps="handled">
          <Input label="اسم المنتج" value={form.name} onChangeText={(v: string) => setForm({ ...form, name: v })} placeholder="اسم المنتج" testID="prod-name" />
          <Input label="العلامة التجارية" value={form.brand} onChangeText={(v: string) => setForm({ ...form, brand: v })} />

          <Text style={styles.label}>الفئة</Text>
          <TouchableOpacity style={styles.select} onPress={() => setShowCats(!showCats)}>
            <Text style={[styles.selectText, !selectedCat && { color: COLORS.textMuted }]}>{selectedCat?.name || "اختاري الفئة"}</Text>
            <Ionicons name={showCats ? "chevron-up" : "chevron-down"} size={20} color={COLORS.primary} />
          </TouchableOpacity>
          {showCats && (
            <View style={styles.dropdown}>
              {cats.map(c => (
                <TouchableOpacity key={c.id} style={styles.dropItem} onPress={() => { setForm({ ...form, category_id: c.id }); setShowCats(false); }}>
                  <Text style={styles.dropText}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Input label="السعر ($)" value={form.price} onChangeText={(v: string) => setForm({ ...form, price: v })} keyboardType="numeric" testID="prod-price" />
          <Input label="السعر بعد الخصم ($)" value={form.discount_price} onChangeText={(v: string) => setForm({ ...form, discount_price: v })} keyboardType="numeric" />
          <Input label="المخزون" value={form.stock} onChangeText={(v: string) => setForm({ ...form, stock: v })} keyboardType="numeric" />
          <Input label="روابط الصور (سطر لكل رابط)" value={form.images} onChangeText={(v: string) => setForm({ ...form, images: v })} multiline />
          <Input label="الوصف" value={form.description} onChangeText={(v: string) => setForm({ ...form, description: v })} multiline />
          <Input label="طريقة الاستخدام" value={form.usage} onChangeText={(v: string) => setForm({ ...form, usage: v })} multiline />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>الأكثر مبيعاً</Text>
            <Switch value={form.is_best_seller} onValueChange={(v) => setForm({ ...form, is_best_seller: v })} trackColor={{ false: COLORS.border, true: COLORS.primary }} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>جديد</Text>
            <Switch value={form.is_new} onValueChange={(v) => setForm({ ...form, is_new: v })} trackColor={{ false: COLORS.border, true: COLORS.primary }} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>رونق الحصرية ✨</Text>
            <Switch value={form.is_rawnaq_exclusive} onValueChange={(v) => setForm({ ...form, is_rawnaq_exclusive: v })} trackColor={{ false: COLORS.border, true: COLORS.accent }} />
          </View>

          <Button title={id ? "حفظ التغييرات" : "إضافة المنتج"} onPress={save} loading={saving} style={{ marginTop: SPACING.lg }} testID="save-product" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  label: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, marginBottom: 6, fontWeight: "600", textAlign: "right" },
  select: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", backgroundColor: "#fff", borderWidth: 1.5, borderColor: COLORS.border, borderRadius: RADIUS.lg, paddingHorizontal: 16, paddingVertical: 14, marginBottom: SPACING.md },
  selectText: { color: COLORS.textPrimary, fontSize: FONTS.size.md },
  dropdown: { backgroundColor: "#fff", borderRadius: RADIUS.lg, marginTop: -10, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  dropItem: { padding: 12, borderBottomWidth: 1, borderColor: COLORS.border },
  dropText: { color: COLORS.textPrimary, fontSize: FONTS.size.md, textAlign: "right" },
  switchRow: {
    flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.lg,
    marginBottom: 8, borderWidth: 1, borderColor: COLORS.border,
  },
  switchLabel: { fontSize: FONTS.size.md, color: COLORS.textPrimary, fontWeight: "600" },
});
