import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  ImageBackground,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "../../src/i18n";
import { COLORS, SPACING, RADIUS } from "../../src/theme";
import LanguageToggle from "../../src/LanguageToggle";
import { api, Trend } from "../../src/api";

const BG = "https://images.unsplash.com/photo-1765046255479-669cf07a0230?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80";

export default function Trends() {
  const { t, isRTL, lang } = useI18n();
  const [trends, setTrends] = useState<Trend[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const data = await api.getTrending();
      setTrends(data);
    } catch (e) {
      console.warn(e);
    }
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const totalPosts = trends.reduce((s, t) => s + t.posts_count, 0);

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="trends-screen">
      <View style={[styles.header, isRTL && styles.rowRev]}>
        <View>
          <Text style={styles.kicker}>{t("trending_now")}</Text>
          <Text style={styles.title}>#{t("tab_trends")}</Text>
        </View>
        <LanguageToggle />
      </View>

      {loading ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator color={COLORS.greenBright} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.greenBright} />
          }
        >
          <ImageBackground source={{ uri: BG }} style={styles.hero} imageStyle={styles.heroImg}>
            <View style={styles.heroOverlay} />
            <Text style={styles.heroNum}>{trends.length}</Text>
            <Text style={styles.heroLabel}>{t("topics_tracked")}</Text>
            <Text style={styles.heroSub}>
              {totalPosts.toLocaleString()} {t("posts")}
            </Text>
          </ImageBackground>

          {trends.map((item, idx) => {
            const tag = lang === "ar" ? item.tag_ar : item.tag_en;
            const up = item.change_pct >= 0;
            const color =
              item.sentiment === "positive"
                ? COLORS.positive
                : item.sentiment === "negative"
                ? COLORS.negative
                : COLORS.textSecondary;
            return (
              <View key={item.id} testID={`trend-${item.id}`} style={[styles.row, isRTL && styles.rowRev, styles.trendRow]}>
                <Text style={styles.rank}>{String(idx + 1).padStart(2, "0")}</Text>
                <View style={{ flex: 1, marginHorizontal: SPACING.md }}>
                  <Text style={[styles.tag, isRTL && styles.rtl]}>{tag}</Text>
                  <Text style={[styles.posts, isRTL && styles.rtl]}>
                    {item.posts_count.toLocaleString()} {t("posts")}
                  </Text>
                </View>
                <View style={[styles.changePill, { borderColor: up ? COLORS.positive : COLORS.negative }]}>
                  <Ionicons
                    name={up ? "trending-up" : "trending-down"}
                    size={12}
                    color={up ? COLORS.positive : COLORS.negative}
                  />
                  <Text style={[styles.changeTxt, { color: up ? COLORS.positive : COLORS.negative }]}>
                    {up ? "+" : ""}{item.change_pct.toFixed(1)}%
                  </Text>
                </View>
                <View style={[styles.dot, { backgroundColor: color }]} />
              </View>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  rowRev: { flexDirection: "row-reverse" },
  kicker: { color: COLORS.greenBright, fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  title: { color: COLORS.white, fontSize: 28, fontWeight: "900", letterSpacing: -1, marginTop: 2 },
  scroll: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  centerWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  hero: {
    height: 180,
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    padding: SPACING.lg,
    justifyContent: "flex-end",
    marginBottom: SPACING.lg,
  },
  heroImg: { borderRadius: RADIUS.lg },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(10,10,10,0.7)" },
  heroNum: { color: COLORS.white, fontSize: 64, fontWeight: "900", letterSpacing: -2 },
  heroLabel: { color: COLORS.greenBright, fontSize: 12, fontWeight: "800", letterSpacing: 2, textTransform: "uppercase" },
  heroSub: { color: COLORS.textSecondary, fontSize: 14, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center" },
  trendRow: {
    backgroundColor: COLORS.bgElevated,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  rank: { color: COLORS.textMuted, fontSize: 18, fontWeight: "900", minWidth: 28 },
  tag: { color: COLORS.white, fontSize: 16, fontWeight: "800" },
  posts: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  changeTxt: { fontSize: 11, fontWeight: "800" },
  dot: { width: 8, height: 8, borderRadius: 4, marginStart: SPACING.sm },
});
