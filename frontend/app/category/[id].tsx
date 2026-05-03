import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";
import { ProductCard } from "../../src/ProductCard";

const SORTS = [
  { k: "newest", l: "الأحدث" },
  { k: "price_asc", l: "السعر ↑" },
  { k: "price_desc", l: "السعر ↓" },
];

export default function CategoryPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [cat, setCat] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [cats, prods] = await Promise.all([
          api.get("/categories"),
          api.get("/products", { params: { category_id: id, sort } }),
        ]);
        setCat(cats.data.find((c: any) => c.id === id));
        setProducts(prods.data);
      } catch {}
      setLoading(false);
    })();
  }, [id, sort]);

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>{cat?.name || "الفئة"}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {SORTS.map(s => (
          <TouchableOpacity
            key={s.k}
            onPress={() => setSort(s.k)}
            style={[styles.filter, sort === s.k && styles.filterActive]}
          >
            <Text style={[styles.filterText, sort === s.k && { color: "#fff" }]}>{s.l}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(i) => i.id}
          numColumns={2}
          contentContainerStyle={{ padding: SPACING.md, gap: 10 }}
          columnWrapperStyle={{ gap: 10, marginBottom: 10 }}
          renderItem={({ item }) => (
            <View style={{ flex: 1 }}>
              <ProductCard product={item} width={undefined as any} />
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>لا يوجد منتجات في هذا القسم</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", padding: SPACING.md },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  title: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary },
  filters: { paddingHorizontal: SPACING.md, gap: 8, flexDirection: "row-reverse" },
  filter: { paddingVertical: 8, paddingHorizontal: 14, backgroundColor: "#fff", borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, marginHorizontal: 4 },
  filterActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { color: COLORS.textPrimary, fontWeight: "600" },
  empty: { textAlign: "center", color: COLORS.textSecondary, marginTop: 40 },
});
