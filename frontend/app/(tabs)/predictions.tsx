import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  ImageBackground,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "../../src/i18n";
import { COLORS, SPACING, RADIUS } from "../../src/theme";
import LanguageToggle from "../../src/LanguageToggle";
import { api, Prediction } from "../../src/api";

const HERO = "https://images.unsplash.com/photo-1762279388979-6a430989284c?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80";

const CAT_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  politics: "business",
  economy: "cash",
  society: "people",
};

export default function Predictions() {
  const { t, isRTL, lang } = useI18n();
  const [items, setItems] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (regenerate = false) => {
    try {
      const data = await api.getPredictions(regenerate);
      setItems(data);
    } catch (e) {
      console.warn("predictions", e);
    }
  };

  useEffect(() => {
    load(false).finally(() => setLoading(false));
  }, []);

  const onRegenerate = async () => {
    setRegenerating(true);
    await load(true);
    setRegenerating(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await load(false);
    setRefreshing(false);
  };

  const horizonLabel = (h: string) =>
    h === "short" ? t("horizon_short") : h === "long" ? t("horizon_long") : t("horizon_mid");

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="predictions-screen">
      <View style={[styles.header, isRTL && styles.rowRev]}>
        <View>
          <Text style={styles.kicker}>{t("future_sub")}</Text>
          <Text style={styles.title}>{t("tab_predictions")}</Text>
        </View>
        <LanguageToggle />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.greenBright} size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.greenBright} />
          }
        >
          <ImageBackground source={{ uri: HERO }} style={styles.hero} imageStyle={styles.heroImg}>
            <View style={styles.heroOverlay} />
            <Text style={[styles.heroTitle, isRTL && styles.rtl]}>{t("future_title")}</Text>
            <Text style={[styles.heroSub, isRTL && styles.rtl]}>{t("future_sub")}</Text>
            <TouchableOpacity
              testID="regenerate-btn"
              style={styles.regenBtn}
              onPress={onRegenerate}
              disabled={regenerating}
            >
              {regenerating ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={14} color={COLORS.white} />
                  <Text style={styles.regenTxt}>{t("regenerate")}</Text>
                </>
              )}
            </TouchableOpacity>
          </ImageBackground>

          {items.map((p) => {
            const title = lang === "ar" ? p.title_ar : p.title_en;
            const summary = lang === "ar" ? p.summary_ar : p.summary_en;
            return (
              <View key={p.id} style={styles.card} testID={`prediction-${p.id}`}>
                <View style={[styles.row, isRTL && styles.rowRev]}>
                  <View style={styles.catIconWrap}>
                    <Ionicons
                      name={CAT_ICON[p.category] || "analytics"}
                      size={16}
                      color={COLORS.greenBright}
                    />
                  </View>
                  <Text style={styles.catLabel}>{t(p.category as any)}</Text>
                  <View style={styles.horizonPill}>
                    <Text style={styles.horizonTxt}>{horizonLabel(p.horizon)}</Text>
                  </View>
                </View>
                <Text style={[styles.cardTitle, isRTL && styles.rtl]}>{title}</Text>
                <Text style={[styles.cardSummary, isRTL && styles.rtl]}>{summary}</Text>
                <View style={styles.confBox}>
                  <View style={[styles.row, { justifyContent: "space-between" }]}>
                    <Text style={styles.confLabel}>{t("confidence")}</Text>
                    <Text style={styles.confNum}>{Math.round(p.confidence * 100)}%</Text>
                  </View>
                  <View style={styles.confTrack}>
                    <View style={[styles.confFill, { width: `${p.confidence * 100}%` }]} />
                  </View>
                </View>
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
  hero: {
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    minHeight: 200,
  },
  heroImg: { borderRadius: RADIUS.lg },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(10,10,10,0.75)" },
  heroTitle: { color: COLORS.white, fontSize: 32, fontWeight: "900", letterSpacing: -1 },
  heroSub: { color: COLORS.textSecondary, fontSize: 14, marginTop: 6 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  regenBtn: {
    alignSelf: "flex-start",
    marginTop: SPACING.lg,
    backgroundColor: COLORS.green,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  regenTxt: { color: COLORS.white, fontWeight: "800", fontSize: 13 },
  card: {
    backgroundColor: COLORS.bgElevated,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  row: { flexDirection: "row", alignItems: "center", gap: SPACING.sm },
  catIconWrap: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  catLabel: { color: COLORS.greenBright, fontSize: 11, fontWeight: "800", letterSpacing: 1.5, textTransform: "uppercase", flex: 1 },
  horizonPill: {
    paddingHorizontal: 8, paddingVertical: 4,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  horizonTxt: { color: COLORS.textSecondary, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  cardTitle: { color: COLORS.white, fontSize: 18, fontWeight: "800", marginTop: SPACING.md, lineHeight: 24 },
  cardSummary: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 22, marginTop: SPACING.sm },
  confBox: { marginTop: SPACING.md, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.border },
  confLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  confNum: { color: COLORS.greenBright, fontSize: 13, fontWeight: "800" },
  confTrack: { height: 4, backgroundColor: COLORS.bgCard, borderRadius: 2, marginTop: 6, overflow: "hidden" },
  confFill: { height: "100%", backgroundColor: COLORS.greenBright },
});
