import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "../../src/i18n";
import { COLORS, SPACING, RADIUS } from "../../src/theme";
import LanguageToggle from "../../src/LanguageToggle";
import { api, Post } from "../../src/api";

const CATEGORIES = ["all", "politics", "economy", "society"] as const;

function timeAgo(iso: string, isRTL: boolean) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return isRTL ? "الآن" : "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}${isRTL ? "د" : "m"}`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}${isRTL ? "س" : "h"}`;
  return `${Math.floor(diff / 86400)}${isRTL ? "ي" : "d"}`;
}

const PLATFORM_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  twitter: "logo-twitter",
  facebook: "logo-facebook",
  youtube: "logo-youtube",
  telegram: "paper-plane",
};

export default function Feed() {
  const { t, isRTL, lang } = useI18n();
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cat, setCat] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (c: string) => {
    try {
      const data = await api.getPosts(c);
      setPosts(data);
    } catch (e) {
      console.warn("feed load", e);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load(cat).finally(() => setLoading(false));
  }, [cat, load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load(cat);
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: Post }) => {
    const content = lang === "ar" ? item.content_ar : item.content_en;
    const sentimentColor =
      item.sentiment === "positive"
        ? COLORS.positive
        : item.sentiment === "negative"
        ? COLORS.negative
        : COLORS.neutral;
    return (
      <TouchableOpacity
        testID={`post-card-${item.id}`}
        style={styles.card}
        onPress={() => router.push(`/post/${item.id}`)}
        activeOpacity={0.85}
      >
        <View style={[styles.row, isRTL && styles.rowRev]}>
          <View style={styles.avatar}>
            <Ionicons
              name={PLATFORM_ICON[item.platform] || "globe"}
              size={18}
              color={COLORS.white}
            />
          </View>
          <View style={styles.authorBox}>
            <Text style={[styles.author, isRTL && styles.rtl]} numberOfLines={1}>
              {item.author}
            </Text>
            <Text style={[styles.handle, isRTL && styles.rtl]}>
              {item.handle} · {timeAgo(item.timestamp, isRTL)}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: sentimentColor + "22", borderColor: sentimentColor }]}>
            <Text style={[styles.badgeTxt, { color: sentimentColor }]}>
              {t(item.sentiment as any)}
            </Text>
          </View>
        </View>
        <Text style={[styles.content, isRTL && styles.rtl]} numberOfLines={4}>
          {content}
        </Text>
        <View style={[styles.row, isRTL && styles.rowRev, { marginTop: SPACING.md }]}>
          <View style={[styles.row, { gap: 6 }]}>
            <Ionicons name="flame" size={14} color={COLORS.textSecondary} />
            <Text style={styles.meta}>{item.engagement.toLocaleString()}</Text>
          </View>
          <View style={styles.catPill}>
            <Text style={styles.catPillTxt}>{t(item.category as any)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="feed-screen">
      <View style={[styles.header, isRTL && styles.rowRev]}>
        <View>
          <Text style={styles.kicker}>{isRTL ? "تغذية مباشرة" : "LIVE FEED"}</Text>
          <Text style={styles.title}>{t("app_name")}</Text>
        </View>
        <LanguageToggle />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            testID={`cat-${c}`}
            onPress={() => setCat(c)}
            style={[styles.chip, cat === c && styles.chipActive]}
          >
            <Text style={[styles.chipTxt, cat === c && styles.chipTxtActive]}>
              {t(c as any)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centerWrap}>
          <ActivityIndicator color={COLORS.greenBright} size="large" />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.greenBright}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>{isRTL ? "لا توجد منشورات" : "No posts"}</Text>
          }
        />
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
  kicker: {
    color: COLORS.greenBright,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
  },
  title: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -1,
    marginTop: 2,
  },
  chipsRow: { paddingHorizontal: SPACING.lg, gap: SPACING.sm, paddingBottom: SPACING.md },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bgElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  chipTxt: { color: COLORS.textSecondary, fontWeight: "700", fontSize: 13 },
  chipTxtActive: { color: COLORS.white },
  listContent: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  card: {
    backgroundColor: COLORS.bgElevated,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, justifyContent: "space-between" },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  authorBox: { flex: 1, marginHorizontal: SPACING.sm },
  author: { color: COLORS.white, fontWeight: "700", fontSize: 14 },
  handle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  badgeTxt: { fontSize: 10, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  content: { color: COLORS.textPrimary, fontSize: 15, lineHeight: 22, marginTop: SPACING.md },
  meta: { color: COLORS.textSecondary, fontSize: 13, fontWeight: "600" },
  catPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.sm,
  },
  catPillTxt: { color: COLORS.textSecondary, fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  centerWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { color: COLORS.textMuted, textAlign: "center", paddingVertical: SPACING.xl },
});
