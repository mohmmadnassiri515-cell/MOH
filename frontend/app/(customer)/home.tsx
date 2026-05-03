import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Avatar, Chip, Input, Stars, VerifiedBadge } from "../../src/ui";
import { categoryIonIcon, formatIQD } from "../../src/utils";
import { useAuth } from "../../src/auth";

type Category = { id: string; name_ar: string; name_en: string; icon: string; estimated_price: number };
type Tech = {
  id: string;
  name: string;
  avatar?: string | null;
  city?: string | null;
  experience_years?: number;
  is_verified?: boolean;
  rating_avg?: number;
  rating_count?: number;
  distance_km?: number | null;
  category_id?: string | null;
  bio?: string | null;
};

type SortKey = "rating" | "nearest" | "experience";

export default function CustomerHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [cats, setCats] = useState<Category[]>([]);
  const [techs, setTechs] = useState<Tech[]>([]);
  const [selCat, setSelCat] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("rating");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    try {
      const [c, t] = await Promise.all([
        api.get<Category[]>("/categories"),
        api.get<Tech[]>("/technicians", {
          params: {
            category_id: selCat || undefined,
            lat: 33.3152,
            lng: 44.3661,
            sort,
          },
        }),
      ]);
      setCats(c.data);
      setTechs(t.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selCat, sort]);

  const filtered = useMemo(() => {
    if (!query.trim()) return techs;
    const q = query.trim();
    return techs.filter((t) => t.name?.includes(q) || t.city?.includes(q) || (t.bio || "").includes(q));
  }, [techs, query]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>أهلاً، {user?.name?.split(" ")[0] || "عزيزي الزبون"}</Text>
          <Text style={styles.question}>أي خدمة تحتاج اليوم؟</Text>
        </View>
        <TouchableOpacity testID="open-profile" onPress={() => router.push("/(customer)/profile")}>
          <Avatar name={user?.name} uri={user?.avatar} size={44} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={{ paddingHorizontal: SPACING.lg }}>
        <Input
          testID="home-search"
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث عن فني أو مهنة..."
          icon="search"
        />
      </View>

      {/* Map-like preview panel */}
      <View style={styles.mapPanel}>
        <View style={styles.mapGrid}>
          {[...Array(4)].map((_, i) => (
            <View key={i} style={styles.mapLine} />
          ))}
          {[...Array(4)].map((_, i) => (
            <View key={`v${i}`} style={[styles.mapLine, styles.mapLineV]} />
          ))}
        </View>
        {techs.slice(0, 6).map((t, i) => (
          <View
            key={t.id}
            style={[
              styles.mapPin,
              {
                top: 20 + ((i * 23) % 90),
                left: 20 + ((i * 47) % 240),
              },
            ]}
          >
            <View style={[styles.pinDot, t.is_verified && { borderColor: COLORS.gold, borderWidth: 2 }]}>
              <Ionicons name="location" size={14} color={COLORS.textInverse} />
            </View>
          </View>
        ))}
        <View style={styles.mapOverlay}>
          <Ionicons name="map-outline" size={16} color={COLORS.textInverse} />
          <Text style={styles.mapOverlayText}>{techs.length} فني متاح قريب منك</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
      >
        <Chip
          testID="cat-all"
          label="الكل"
          icon="apps"
          active={!selCat}
          onPress={() => setSelCat(null)}
        />
        {cats.map((c) => (
          <Chip
            key={c.id}
            testID={`cat-${c.name_en.toLowerCase()}`}
            label={c.name_ar}
            icon={categoryIonIcon(c.icon)}
            active={selCat === c.id}
            onPress={() => setSelCat(selCat === c.id ? null : c.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>ترتيب:</Text>
        {[
          { k: "rating", l: "الأعلى تقييماً" },
          { k: "nearest", l: "الأقرب" },
          { k: "experience", l: "الأكثر خبرة" },
        ].map((s) => (
          <TouchableOpacity
            key={s.k}
            testID={`sort-${s.k}`}
            onPress={() => setSort(s.k as SortKey)}
            style={[styles.sortPill, sort === s.k && { backgroundColor: COLORS.primary }]}
          >
            <Text
              style={[styles.sortPillText, sort === s.k && { color: COLORS.textInverse }]}
            >
              {s.l}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: SPACING.xl }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="search" size={40} color={COLORS.textDisabled} />
              <Text style={styles.emptyText}>لا يوجد فنيون مطابقون حالياً</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`tech-card-${item.id}`}
              activeOpacity={0.9}
              onPress={() => router.push(`/technician/${item.id}`)}
              style={styles.techCard}
            >
              <Avatar name={item.name} uri={item.avatar} size={60} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={styles.techName}>{item.name}</Text>
                  {item.is_verified && <VerifiedBadge />}
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 }}>
                  <Stars value={item.rating_avg || 0} />
                  <Text style={styles.techSub}>
                    ({item.rating_count || 0})
                  </Text>
                  <Text style={styles.dot}>•</Text>
                  <Text style={styles.techSub}>{item.experience_years || 0} سنوات خبرة</Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6, gap: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.techSub}>
                      {item.distance_km != null ? `${item.distance_km} كم` : item.city || "—"}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Ionicons name="wallet-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.techSub}>
                      {formatIQD(cats.find((c) => c.id === item.category_id)?.estimated_price)}
                    </Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-back" size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  hello: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textSecondary },
  question: { fontFamily: FONTS.h2, fontSize: 22, color: COLORS.textPrimary, marginTop: 2 },
  mapPanel: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    height: 140,
    borderRadius: RADIUS.lg,
    backgroundColor: "#102A43",
    overflow: "hidden",
    ...SHADOWS.md,
  },
  mapGrid: { position: "absolute", inset: 0 as any, top: 0, left: 0, right: 0, bottom: 0 },
  mapLine: {
    position: "absolute",
    height: 1,
    left: 0,
    right: 0,
    backgroundColor: "rgba(148,163,184,0.15)",
    top: "25%",
  },
  mapLineV: { width: 1, height: "100%", top: 0, left: "25%", right: undefined, bottom: 0 } as any,
  mapPin: { position: "absolute" },
  pinDot: {
    width: 26,
    height: 26,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  mapOverlay: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(10,37,64,0.8)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    alignSelf: "flex-start",
  },
  mapOverlayText: { color: COLORS.textInverse, fontFamily: FONTS.bodyMedium, fontSize: 12 },
  catRow: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, gap: SPACING.sm },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  sortLabel: { fontFamily: FONTS.bodyMedium, color: COLORS.textSecondary, fontSize: 12 },
  sortPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
  },
  sortPillText: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.primary },
  list: { padding: SPACING.lg, paddingTop: 0, gap: SPACING.md },
  techCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  techName: { fontFamily: FONTS.bodyBold, fontSize: 16, color: COLORS.textPrimary },
  techSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary },
  dot: { color: COLORS.textDisabled, fontSize: 12 },
  empty: { alignItems: "center", paddingVertical: 48, gap: 10 },
  emptyText: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 14 },
});
