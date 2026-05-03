import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, FlatList, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";

const { width } = Dimensions.get("window");

export default function Categories() {
  const router = useRouter();
  const [cats, setCats] = useState<any[]>([]);

  useEffect(() => {
    api.get("/categories").then(r => setCats(r.data)).catch(() => {});
  }, []);

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>جميع الأقسام</Text>
      </View>
      <FlatList
        data={cats}
        keyExtractor={(i) => i.id}
        numColumns={2}
        contentContainerStyle={{ padding: SPACING.md, gap: 12 }}
        columnWrapperStyle={{ gap: 12, marginBottom: 12 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.cat}
            onPress={() => router.push(`/category/${item.id}` as any)}
            testID={`cat-${item.id}`}
          >
            {item.image ? (
              <Image source={{ uri: item.image }} style={styles.catImg} />
            ) : (
              <View style={[styles.catImg, { alignItems: "center", justifyContent: "center" }]}>
                <Ionicons name="flower" size={40} color={COLORS.primary} />
              </View>
            )}
            <View style={styles.overlay} />
            <View style={styles.catFooter}>
              <Text style={styles.catName}>{item.name}</Text>
              <Ionicons name="chevron-back" size={18} color="#fff" />
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.md },
  title: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right" },
  cat: {
    flex: 1, aspectRatio: 1, borderRadius: RADIUS.xl,
    overflow: "hidden", backgroundColor: COLORS.secondary,
    borderWidth: 1, borderColor: COLORS.border,
  },
  catImg: { width: "100%", height: "100%", position: "absolute" },
  overlay: {
    position: "absolute", width: "100%", height: "100%",
    backgroundColor: "rgba(44, 26, 29, 0.25)",
  },
  catFooter: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center",
    padding: SPACING.md,
    backgroundColor: "rgba(155, 17, 30, 0.85)",
  },
  catName: { color: "#fff", fontSize: FONTS.size.lg, fontWeight: "800" },
});
