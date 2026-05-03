import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "../../src/i18n";
import { COLORS, SPACING, RADIUS } from "../../src/theme";
import LanguageToggle from "../../src/LanguageToggle";
import { api, SentimentData } from "../../src/api";

export default function SentimentScreen() {
  const { t, isRTL } = useI18n();
  const [data, setData] = useState<SentimentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const d = await api.getSentiment();
      setData(d);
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

  if (loading || !data) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.greenBright} />
        </View>
      </SafeAreaView>
    );
  }

  const total = data.total || 1;
  const pct = (n: number) => Math.round((n / total) * 100);

  const bars: { key: keyof SentimentData; color: string; value: number }[] = [
    { key: "positive", color: COLORS.positive, value: data.positive },
    { key: "neutral", color: COLORS.neutral, value: data.neutral },
    { key: "negative", color: COLORS.negative, value: data.negative },
  ];

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="sentiment-screen">
      <View style={[styles.header, isRTL && styles.rowRev]}>
        <View>
          <Text style={styles.kicker}>{t("sentiment_overview")}</Text>
          <Text style={styles.title}>{t("tab_sentiment")}</Text>
        </View>
        <LanguageToggle />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.greenBright} />
        }
      >
        <View style={styles.donutCard}>
          <Text style={styles.totalNum}>{data.total}</Text>
          <Text style={styles.totalLabel}>{t("total_posts")}</Text>

          <View style={styles.barsWrap}>
            {bars.map((b) => (
              <View key={b.key} style={{ marginBottom: SPACING.md }} testID={`bar-${b.key}`}>
                <View style={[styles.row, isRTL && styles.rowRev]}>
                  <Text style={[styles.barLabel, isRTL && styles.rtl]}>{t(b.key as any)}</Text>
                  <Text style={[styles.barVal, { color: b.color }]}>
                    {pct(b.value)}% · {b.value}
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { backgroundColor: b.color, width: `${pct(b.value)}%` },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        <Text style={[styles.sectionTitle, isRTL && styles.rtl]}>{t("by_category")}</Text>
        {Object.entries(data.by_category).map(([cat, vals]) => {
          const sum = vals.positive + vals.negative + vals.neutral;
          return (
            <View key={cat} style={styles.catCard} testID={`cat-card-${cat}`}>
              <View style={[styles.row, isRTL && styles.rowRev, { marginBottom: SPACING.sm }]}>
                <Text style={styles.catName}>{t(cat as any)}</Text>
                <Text style={styles.catCount}>{sum}</Text>
              </View>
              <View style={styles.stackedBar}>
                {sum > 0 && (
                  <>
                    <View style={[styles.stackPart, { flex: vals.positive, backgroundColor: COLORS.positive }]} />
                    <View style={[styles.stackPart, { flex: vals.neutral, backgroundColor: COLORS.neutral }]} />
                    <View style={[styles.stackPart, { flex: vals.negative, backgroundColor: COLORS.negative }]} />
                  </>
                )}
              </View>
              <View style={[styles.row, { gap: SPACING.md, marginTop: SPACING.sm, justifyContent: "flex-start" }]}>
                <Legend color={COLORS.positive} label={`${vals.positive} +`} />
                <Legend color={COLORS.neutral} label={`${vals.neutral} =`} />
                <Legend color={COLORS.negative} label={`${vals.negative} −`} />
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendTxt}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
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
  donutCard: {
    backgroundColor: COLORS.bgElevated,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  totalNum: { color: COLORS.white, fontSize: 64, fontWeight: "900", letterSpacing: -3, textAlign: "center" },
  totalLabel: {
    color: COLORS.greenBright,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    textAlign: "center",
    textTransform: "uppercase",
    marginBottom: SPACING.lg,
  },
  barsWrap: { marginTop: SPACING.md },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  barLabel: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "700" },
  barVal: { fontSize: 13, fontWeight: "800" },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  barTrack: {
    height: 10,
    backgroundColor: COLORS.bgCard,
    borderRadius: 5,
    marginTop: 6,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 5 },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: SPACING.md,
  },
  catCard: {
    backgroundColor: COLORS.bgElevated,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  catName: { color: COLORS.white, fontSize: 15, fontWeight: "700", textTransform: "capitalize" },
  catCount: { color: COLORS.textSecondary, fontSize: 13, fontWeight: "700" },
  stackedBar: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: COLORS.bgCard },
  stackPart: { height: "100%" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendTxt: { color: COLORS.textSecondary, fontSize: 11, fontWeight: "700" },
});
