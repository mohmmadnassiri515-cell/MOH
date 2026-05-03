import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Modal, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { Button, Input } from "../../src/ui";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

export default function AdminCategories() {
  const router = useRouter();
  const [cats, setCats] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", image: "", order: "0" });

  const load = async () => {
    const { data } = await api.get("/categories");
    setCats(data);
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  const save = async () => {
    if (!form.name) return;
    await api.post("/admin/categories", { name: form.name, image: form.image, order: parseInt(form.order) || 0 });
    setOpen(false);
    setForm({ name: "", image: "", order: "0" });
    load();
  };

  const remove = (id: string) => {
    Alert.alert("حذف", "حذف الفئة؟", [
      { text: "إلغاء" },
      { text: "حذف", style: "destructive", onPress: async () => { await api.delete(`/admin/categories/${id}`); load(); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>الفئات</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setOpen(true)}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={cats}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: SPACING.md }}
        renderItem={({ item }) => (
          <View style={styles.cat}>
            {item.image ? (
              <Image source={{ uri: item.image }} style={styles.img} />
            ) : (
              <View style={[styles.img, { alignItems: "center", justifyContent: "center" }]}>
                <Ionicons name="flower" size={28} color={COLORS.primary} />
              </View>
            )}
            <Text style={styles.name}>{item.name}</Text>
            <TouchableOpacity onPress={() => remove(item.id)}>
              <Ionicons name="trash-outline" size={20} color={COLORS.destructive} />
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>فئة جديدة</Text>
            <Input label="الاسم" value={form.name} onChangeText={(v: string) => setForm({ ...form, name: v })} />
            <Input label="رابط الصورة" value={form.image} onChangeText={(v: string) => setForm({ ...form, image: v })} />
            <Input label="الترتيب" value={form.order} onChangeText={(v: string) => setForm({ ...form, order: v })} keyboardType="numeric" />
            <View style={{ flexDirection: "row-reverse", gap: 10 }}>
              <Button title="حفظ" onPress={save} style={{ flex: 1 }} />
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
  cat: { flexDirection: "row-reverse", backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.xl, marginBottom: 10, alignItems: "center", gap: 12, borderWidth: 1, borderColor: COLORS.border },
  img: { width: 50, height: 50, borderRadius: RADIUS.lg, backgroundColor: COLORS.secondary },
  name: { flex: 1, fontWeight: "700", color: COLORS.textPrimary, textAlign: "right", fontSize: FONTS.size.md },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalBox: { backgroundColor: COLORS.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.md },
  modalTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginBottom: SPACING.md },
});
