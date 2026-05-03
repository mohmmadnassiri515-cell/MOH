import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, Modal } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { Button, Input } from "../src/ui";
import { COLORS, FONTS, RADIUS, SPACING, GOVERNORATES } from "../src/theme";

export default function Addresses() {
  const router = useRouter();
  const [addrs, setAddrs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gov, setGov] = useState("");
  const [city, setCity] = useState("");
  const [landmark, setLandmark] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectGov, setSelectGov] = useState(false);
  const [selectCity, setSelectCity] = useState(false);

  const load = async () => {
    const { data } = await api.get("/addresses");
    setAddrs(data);
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  const save = async () => {
    if (!name || !phone || !gov || !city || !landmark) {
      Alert.alert("تنبيه", "يرجى ملء جميع الحقول");
      return;
    }
    setSaving(true);
    try {
      await api.post("/addresses", { full_name: name, phone, governorate: gov, city, landmark, is_default: addrs.length === 0 });
      setName(""); setPhone(""); setGov(""); setCity(""); setLandmark("");
      setOpen(false);
      load();
    } catch {
      Alert.alert("خطأ", "فشل حفظ العنوان");
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    await api.delete(`/addresses/${id}`);
    load();
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>عناويني</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
        {addrs.map(a => (
          <View key={a.id} style={styles.addr}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 6 }}>
                <Text style={styles.addrName}>{a.full_name}</Text>
                {a.is_default && <View style={styles.defaultBadge}><Text style={styles.defaultText}>افتراضي</Text></View>}
              </View>
              <Text style={styles.addrPhone}>{a.phone}</Text>
              <Text style={styles.addrDetail}>{a.governorate} - {a.city}</Text>
              <Text style={styles.addrDetail}>📍 {a.landmark}</Text>
            </View>
            <TouchableOpacity onPress={() => remove(a.id)}>
              <Ionicons name="trash-outline" size={22} color={COLORS.destructive} />
            </TouchableOpacity>
          </View>
        ))}
        {addrs.length === 0 && <Text style={styles.empty}>لا توجد عناوين مسجلة</Text>}
        <Button title="+ إضافة عنوان جديد" onPress={() => setOpen(true)} style={{ marginTop: SPACING.md }} variant="secondary" testID="add-address-btn" />
      </ScrollView>

      <Modal visible={open} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBox}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>عنوان جديد</Text>
              <Input label="الاسم الثلاثي" value={name} onChangeText={setName} placeholder="اسمك الثلاثي" testID="addr-name" />
              <Input label="رقم الهاتف" value={phone} onChangeText={setPhone} placeholder="07XX XXX XXXX" keyboardType="phone-pad" testID="addr-phone" />

              {/* Governorate selector */}
              <Text style={styles.label}>المحافظة</Text>
              <TouchableOpacity style={styles.select} onPress={() => setSelectGov(!selectGov)} testID="addr-gov">
                <Text style={[styles.selectText, !gov && { color: COLORS.textMuted }]}>{gov || "اختاري المحافظة"}</Text>
                <Ionicons name={selectGov ? "chevron-up" : "chevron-down"} size={20} color={COLORS.primary} />
              </TouchableOpacity>
              {selectGov && (
                <View style={styles.dropdown}>
                  {Object.keys(GOVERNORATES).map(g => (
                    <TouchableOpacity key={g} style={styles.dropItem} onPress={() => { setGov(g); setCity(""); setSelectGov(false); }}>
                      <Text style={styles.dropText}>{g}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {gov && (
                <>
                  <Text style={styles.label}>القضاء / المدينة</Text>
                  <TouchableOpacity style={styles.select} onPress={() => setSelectCity(!selectCity)} testID="addr-city">
                    <Text style={[styles.selectText, !city && { color: COLORS.textMuted }]}>{city || "اختاري المدينة"}</Text>
                    <Ionicons name={selectCity ? "chevron-up" : "chevron-down"} size={20} color={COLORS.primary} />
                  </TouchableOpacity>
                  {selectCity && (
                    <View style={styles.dropdown}>
                      {GOVERNORATES[gov].map(cc => (
                        <TouchableOpacity key={cc} style={styles.dropItem} onPress={() => { setCity(cc); setSelectCity(false); }}>
                          <Text style={styles.dropText}>{cc}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </>
              )}

              <Input label="أقرب نقطة دالة" value={landmark} onChangeText={setLandmark} placeholder="مثال: خلف جامع الشهداء" multiline testID="addr-landmark" />

              <View style={{ flexDirection: "row-reverse", gap: 10 }}>
                <Button title="حفظ العنوان" onPress={save} loading={saving} style={{ flex: 1 }} testID="save-address" />
                <Button title="إلغاء" onPress={() => setOpen(false)} variant="outline" style={{ flex: 1 }} />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  addr: {
    flexDirection: "row-reverse", backgroundColor: "#fff", borderRadius: RADIUS.xl,
    padding: SPACING.md, marginBottom: 10, gap: 10, alignItems: "center",
    borderWidth: 1, borderColor: COLORS.border,
  },
  addrName: { fontSize: FONTS.size.md, fontWeight: "800", color: COLORS.textPrimary, textAlign: "right" },
  addrPhone: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right", marginTop: 2 },
  addrDetail: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, textAlign: "right", marginTop: 2 },
  defaultBadge: { backgroundColor: COLORS.accent, paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.pill },
  defaultText: { color: "#fff", fontSize: FONTS.size.xs, fontWeight: "700" },
  empty: { textAlign: "center", color: COLORS.textSecondary, marginTop: 30 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalBox: { backgroundColor: COLORS.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.md, maxHeight: "90%" },
  modalTitle: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginBottom: SPACING.md },
  label: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, marginBottom: 6, fontWeight: "600", textAlign: "right" },
  select: {
    flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "#fff", borderWidth: 1.5, borderColor: COLORS.border,
    borderRadius: RADIUS.lg, paddingHorizontal: 16, paddingVertical: 14, marginBottom: SPACING.md,
  },
  selectText: { color: COLORS.textPrimary, fontSize: FONTS.size.md },
  dropdown: {
    backgroundColor: "#fff", borderRadius: RADIUS.lg, marginTop: -10, marginBottom: SPACING.md,
    maxHeight: 200, borderWidth: 1, borderColor: COLORS.border,
  },
  dropItem: { padding: 12, borderBottomWidth: 1, borderColor: COLORS.border },
  dropText: { color: COLORS.textPrimary, fontSize: FONTS.size.md, textAlign: "right" },
});
