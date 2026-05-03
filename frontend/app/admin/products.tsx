import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { Button } from "../../src/ui";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

export default function AdminProducts() {
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);

  useFocusEffect(useCallback(() => {
    api.get("/products", { params: { limit: 500 } }).then(r => setProducts(r.data));
  }, []));

  const remove = (id: string) => {
    Alert.alert("حذف المنتج", "هل أنت متأكدة؟", [
      { text: "إلغاء", style: "cancel" },
      { text: "حذف", style: "destructive", onPress: async () => {
        await api.delete(`/admin/products/${id}`);
        setProducts(p => p.filter(x => x.id !== id));
      }},
    ]);
  };

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>إدارة المنتجات</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push("/admin/product-form" as any)} testID="add-product-btn">
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={products}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: SPACING.md }}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Image source={{ uri: item.images?.[0] }} style={styles.img} />
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
              <Text style={styles.price}>{(item.discount_price || item.price).toFixed(2)} $</Text>
              <Text style={styles.stock}>المخزون: {item.stock}</Text>
            </View>
            <View style={{ gap: 6 }}>
              <TouchableOpacity style={styles.iconBtn} onPress={() => router.push({ pathname: "/admin/product-form", params: { id: item.id } } as any)}>
                <Ionicons name="pencil" size={18} color={COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.iconBtn, { backgroundColor: "#FEE2E2" }]} onPress={() => remove(item.id)}>
                <Ionicons name="trash" size={18} color={COLORS.destructive} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  item: {
    flexDirection: "row-reverse", backgroundColor: "#fff", padding: 10,
    borderRadius: RADIUS.xl, marginBottom: 10, alignItems: "center",
    borderWidth: 1, borderColor: COLORS.border,
  },
  img: { width: 70, height: 70, borderRadius: RADIUS.lg, backgroundColor: COLORS.secondary },
  name: { fontWeight: "700", color: COLORS.textPrimary, textAlign: "right" },
  price: { color: COLORS.primary, fontWeight: "900", marginTop: 2, textAlign: "right" },
  stock: { color: COLORS.textSecondary, fontSize: FONTS.size.xs, textAlign: "right" },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
});
