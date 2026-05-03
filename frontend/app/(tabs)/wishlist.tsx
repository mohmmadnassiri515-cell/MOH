import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING } from "../../src/theme";
import { ProductCard } from "../../src/ProductCard";
import { Button } from "../../src/ui";

export default function Wishlist() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useFocusEffect(useCallback(() => {
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/wishlist");
        setItems(data);
      } catch {}
      setLoading(false);
    })();
  }, []));

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>المفضلة</Text>
      </View>
      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 60 }} />
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={90} color={COLORS.secondary} />
          <Text style={styles.emptyTitle}>لا يوجد منتجات في المفضلة</Text>
          <Text style={styles.emptySub}>احفظي منتجاتك المفضلة هنا</Text>
          <Button title="استكشفي المنتجات" onPress={() => router.push("/(tabs)" as any)} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          numColumns={2}
          contentContainerStyle={{ padding: SPACING.md, gap: 10 }}
          columnWrapperStyle={{ gap: 10, marginBottom: 10 }}
          renderItem={({ item }) => (
            <View style={{ flex: 1 }}>
              <ProductCard product={item} width={undefined as any} />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.md },
  title: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: SPACING.xl },
  emptyTitle: { fontSize: FONTS.size.xl, fontWeight: "900", color: COLORS.textPrimary, marginTop: SPACING.md },
  emptySub: { fontSize: FONTS.size.md, color: COLORS.textSecondary, marginTop: 6 },
});
