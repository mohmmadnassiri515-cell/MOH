import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { Button, Input } from "../../src/ui";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

export default function AdminCustomers() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [amount, setAmount] = useState("");

  const load = async () => {
    const { data } = await api.get("/admin/customers");
    setUsers(data);
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  const adjustWallet = async () => {
    const v = parseFloat(amount);
    if (isNaN(v)) { Alert.alert("خطأ", "قيمة غير صالحة"); return; }
    await api.put(`/admin/customers/${editing.id}/wallet`, { amount: v });
    setEditing(null); setAmount("");
    load();
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>العملاء</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={users}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: SPACING.md }}
        renderItem={({ item }) => (
          <View style={styles.user}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.name?.[0] || "?"}</Text>
            </View>
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.email}>{item.email}</Text>
              <View style={{ flexDirection: "row-reverse", gap: 12, marginTop: 4 }}>
                <Text style={styles.meta}>💰 {(item.wallet_balance || 0).toFixed(2)} $</Text>
                <Text style={styles.meta}>⭐ {item.loyalty_points || 0}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.editBtn} onPress={() => { setEditing(item); setAmount(""); }}>
              <Ionicons name="wallet-outline" size={20} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>لا يوجد عملاء</Text>}
      />

      <Modal visible={!!editing} transparent animationType="slide" onRequestClose={() => setEditing(null)}>
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>تعديل المحفظة</Text>
            <Text style={styles.userLabel}>{editing?.name} - {editing?.email}</Text>
            <Text style={styles.current}>الرصيد الحالي: {(editing?.wallet_balance || 0).toFixed(2)} $</Text>
            <Input label="القيمة (+ إضافة / - خصم)" value={amount} onChangeText={setAmount} placeholder="مثال: 10 أو -5" keyboardType="numeric" />
            <View style={{ flexDirection: "row-reverse", gap: 10 }}>
              <Button title="تطبيق" onPress={adjustWallet} style={{ flex: 1 }} />
              <Button title="إلغاء" onPress={() => setEditing(null)} variant="outline" style={{ flex: 1 }} />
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
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  user: { flexDirection: "row-reverse", backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.xl, marginBottom: 10, alignItems: "center", borderWidth: 1, borderColor: COLORS.border },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 22, fontWeight: "900" },
  name: { fontWeight: "800", color: COLORS.textPrimary, textAlign: "right" },
  email: { color: COLORS.textSecondary, fontSize: FONTS.size.sm, textAlign: "right" },
  meta: { fontSize: FONTS.size.xs, color: COLORS.primary, fontWeight: "700" },
  editBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", color: COLORS.textSecondary, marginTop: 40 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalBox: { backgroundColor: COLORS.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: SPACING.md },
  modalTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginBottom: 6 },
  userLabel: { color: COLORS.textSecondary, textAlign: "right", marginBottom: 4 },
  current: { color: COLORS.primary, fontWeight: "800", textAlign: "right", marginBottom: SPACING.md },
});
