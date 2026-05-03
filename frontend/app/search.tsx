import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../src/theme";
import { ProductCard } from "../src/ProductCard";

export default function Search() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async (search?: string) => {
    setLoading(true);
    try {
      const { data } = await api.get("/products", {
        params: {
          search: search || undefined,
          best_sellers: params.best_sellers ? true : undefined,
          new_arrivals: params.new_arrivals ? true : undefined,
        },
      });
      setItems(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="ابحثي عن منتج..."
            placeholderTextColor={COLORS.textMuted}
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => load(q)}
            returnKeyType="search"
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          numColumns={2}
          contentContainerStyle={{ padding: SPACING.md, gap: 10 }}
          columnWrapperStyle={{ gap: 10, marginBottom: 10 }}
          renderItem={({ item }) => <View style={{ flex: 1 }}><ProductCard product={item} width={undefined as any} /></View>}
          ListEmptyComponent={<Text style={styles.empty}>لا توجد نتائج</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: "row-reverse", alignItems: "center", padding: SPACING.md, gap: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" },
  searchBox: {
    flex: 1, flexDirection: "row-reverse", alignItems: "center",
    backgroundColor: "#fff", borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md, gap: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, textAlign: "right", color: COLORS.textPrimary, fontSize: FONTS.size.md },
  empty: { textAlign: "center", color: COLORS.textSecondary, marginTop: 40 },
});
