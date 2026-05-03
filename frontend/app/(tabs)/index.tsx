import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, FlatList, Dimensions, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";
import { useAuth } from "../../src/AuthContext";
import { ProductCard } from "../../src/ProductCard";
import { SectionHeader } from "../../src/ui";

const { width: SCREEN_W } = Dimensions.get("window");
const BANNER_H = 200;

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const [banners, setBanners] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [newArrivals, setNewArrivals] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerIdx, setBannerIdx] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [b, c, n, bs] = await Promise.all([
        api.get("/banners"),
        api.get("/categories"),
        api.get("/products", { params: { new_arrivals: true, limit: 10 } }),
        api.get("/products", { params: { best_sellers: true, limit: 10 } }),
      ]);
      setBanners(b.data); setCategories(c.data);
      setNewArrivals(n.data); setBestSellers(bs.data);
    } catch (e) { console.log("load error", e); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => {
      setBannerIdx(prev => {
        const nxt = (prev + 1) % banners.length;
        scrollRef.current?.scrollTo({ x: nxt * SCREEN_W, animated: true });
        return nxt;
      });
    }, 4000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (loading) {
    return (
      <SafeAreaView style={styles.c}>
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 100 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>مرحباً {user?.name?.split(" ")[0] || "عزيزتي"} 👋</Text>
            <Text style={styles.subgreeting}>اكتشفي منتجاتنا الفاخرة</Text>
          </View>
          <TouchableOpacity style={styles.logo} onPress={() => router.push("/(tabs)/profile" as any)}>
            <Text style={styles.logoText}>رونق</Text>
            <Text style={styles.logoSub}>Beauty</Text>
          </TouchableOpacity>
        </View>

        {/* Search bar */}
        <TouchableOpacity style={styles.searchBox} onPress={() => router.push("/search" as any)} testID="search-box">
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <Text style={styles.searchText}>ابحثي عن منتج...</Text>
        </TouchableOpacity>

        {/* Banner Carousel */}
        {banners.length > 0 && (
          <View style={styles.bannerWrap}>
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setBannerIdx(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))}
            >
              {banners.map((b, i) => (
                <TouchableOpacity key={b.id} style={{ width: SCREEN_W }} activeOpacity={0.9}>
                  <View style={styles.banner}>
                    <Image source={{ uri: b.image }} style={styles.bannerImg} />
                    <View style={styles.bannerOverlay}>
                      <View style={styles.bannerText}>
                        <Text style={styles.bannerTitle}>{b.title}</Text>
                        <Text style={styles.bannerSub}>{b.subtitle}</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.dots}>
              {banners.map((_, i) => (
                <View key={i} style={[styles.dot, i === bannerIdx && styles.dotActive]} />
              ))}
            </View>
          </View>
        )}

        {/* Categories */}
        <SectionHeader title="الأقسام" onMore={() => router.push("/(tabs)/categories" as any)} />
        <View style={styles.catGrid}>
          {categories.map((cat) => (
            <TouchableOpacity key={cat.id} style={styles.catItem} onPress={() => router.push(`/category/${cat.id}` as any)} testID={`home-cat-${cat.id}`}>
              <View style={styles.catImgWrap}>
                {cat.image ? (
                  <Image source={{ uri: cat.image }} style={styles.catImg} />
                ) : (
                  <Ionicons name="flower" size={32} color={COLORS.primary} />
                )}
              </View>
              <Text style={styles.catName}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* New Arrivals */}
        <SectionHeader title="أحدث المنتجات" onMore={() => router.push("/search?new_arrivals=1" as any)} />
        <FlatList
          data={newArrivals}
          horizontal
          inverted
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: SPACING.md, gap: 12 }}
          renderItem={({ item }) => (
            <View style={{ marginLeft: 12 }}>
              <ProductCard product={item} width={160} />
            </View>
          )}
        />

        {/* Best Sellers */}
        <SectionHeader title="الأكثر مبيعاً" onMore={() => router.push("/search?best_sellers=1" as any)} />
        <FlatList
          data={bestSellers}
          horizontal
          inverted
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: SPACING.md, gap: 12 }}
          renderItem={({ item }) => (
            <View style={{ marginLeft: 12 }}>
              <ProductCard product={item} width={160} />
            </View>
          )}
        />

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    padding: SPACING.md,
  },
  greeting: { fontSize: FONTS.size.lg, fontWeight: "800", color: COLORS.textPrimary, textAlign: "right" },
  subgreeting: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, marginTop: 2 },
  logo: {
    width: 55, height: 55, borderRadius: 28,
    backgroundColor: COLORS.primary, borderWidth: 2, borderColor: COLORS.accent,
    alignItems: "center", justifyContent: "center",
  },
  logoText: { color: "#fff", fontSize: 14, fontWeight: "900" },
  logoSub: { color: COLORS.accent, fontSize: 7, fontWeight: "700", letterSpacing: 1 },
  searchBox: {
    flexDirection: "row-reverse", alignItems: "center", gap: 8,
    backgroundColor: COLORS.secondary, marginHorizontal: SPACING.md,
    paddingHorizontal: SPACING.md, paddingVertical: 12, borderRadius: RADIUS.pill,
  },
  searchText: { color: COLORS.textMuted, fontSize: FONTS.size.md, flex: 1, textAlign: "right" },
  bannerWrap: { marginTop: SPACING.md, height: BANNER_H + 20 },
  banner: {
    marginHorizontal: SPACING.md,
    width: SCREEN_W - SPACING.md * 2,
    height: BANNER_H,
    borderRadius: RADIUS.xl,
    overflow: "hidden",
    backgroundColor: COLORS.primary,
  },
  bannerImg: { width: "100%", height: "100%", position: "absolute" },
  bannerOverlay: {
    width: "100%", height: "100%",
    backgroundColor: "rgba(44, 26, 29, 0.45)",
    justifyContent: "flex-end",
    padding: SPACING.md,
  },
  bannerText: {},
  bannerTitle: { color: "#fff", fontSize: FONTS.size.xxl, fontWeight: "900", textAlign: "right" },
  bannerSub: { color: COLORS.accent, fontSize: FONTS.size.md, marginTop: 4, textAlign: "right", fontWeight: "600" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.border },
  dotActive: { backgroundColor: COLORS.primary, width: 24 },
  catGrid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    paddingHorizontal: SPACING.md,
    gap: 12,
  },
  catItem: {
    width: (SCREEN_W - SPACING.md * 2 - 12 * 3) / 4,
    alignItems: "center",
  },
  catImgWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center",
    overflow: "hidden", borderWidth: 2, borderColor: COLORS.accent,
  },
  catImg: { width: "100%", height: "100%" },
  catName: { fontSize: FONTS.size.xs, color: COLORS.textPrimary, fontWeight: "700", marginTop: 6, textAlign: "center" },
});
