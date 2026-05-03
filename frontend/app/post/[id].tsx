import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "../../src/i18n";
import { COLORS, SPACING, RADIUS } from "../../src/theme";
import { api, Post, Analysis } from "../../src/api";

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t, isRTL, lang } = useI18n();
  const [post, setPost] = useState<Post | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.getPost(id).then(setPost).catch((e) => console.warn(e)).finally(() => setLoading(false));
  }, [id]);

  const runAnalyze = async () => {
    if (!post) return;
    setAnalyzing(true);
    try {
      const text = lang === "ar" ? post.content_ar : post.content_en;
      const a = await api.analyze(text, lang);
      setAnalysis(a);
    } catch (e) {
      console.warn(e);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading || !post) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.greenBright} />
        </View>
      </SafeAreaView>
    );
  }

  const content = lang === "ar" ? post.content_ar : post.content_en;
  const sentimentColor =
    post.sentiment === "positive"
      ? COLORS.positive
      : post.sentiment === "negative"
      ? COLORS.negative
      : COLORS.neutral;

  return (
    <SafeAreaView style={styles.root} edges={["top"]} testID="post-detail-screen">
      <View style={[styles.header, isRTL && styles.rowRev]}>
        <TouchableOpacity onPress={() => router.back()} testID="back-btn" style={styles.backBtn}>
          <Ionicons name={isRTL ? "chevron-forward" : "chevron-back"} size={20} color={COLORS.white} />
          <Text style={styles.backTxt}>{t("back")}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.row, isRTL && styles.rowRev, { marginBottom: SPACING.md }]}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={22} color={COLORS.white} />
          </View>
          <View style={{ flex: 1, marginHorizontal: SPACING.sm }}>
            <Text style={[styles.author, isRTL && styles.rtl]}>{post.author}</Text>
            <Text style={[styles.handle, isRTL && styles.rtl]}>
              {post.handle} · {post.platform}
            </Text>
          </View>
          <View style={[styles.badge, { borderColor: sentimentColor, backgroundColor: sentimentColor + "22" }]}>
            <Text style={[styles.badgeTxt, { color: sentimentColor }]}>{t(post.sentiment as any)}</Text>
          </View>
        </View>

        <Text style={[styles.content, isRTL && styles.rtl]}>{content}</Text>

        <View style={[styles.row, isRTL && styles.rowRev, { marginTop: SPACING.lg, gap: SPACING.sm, flexWrap: "wrap" }]}>
          {post.hashtags.map((h) => (
            <View key={h} style={styles.tagPill}>
              <Text style={styles.tagPillTxt}>{h}</Text>
            </View>
          ))}
        </View>

        <View style={styles.metaRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.metaLbl}>{t("engagement")}</Text>
            <Text style={styles.metaVal}>{post.engagement.toLocaleString()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.metaLbl}>{isRTL ? "الفئة" : "CATEGORY"}</Text>
            <Text style={styles.metaVal}>{t(post.category as any)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.metaLbl}>{isRTL ? "المنصة" : "PLATFORM"}</Text>
            <Text style={[styles.metaVal, { textTransform: "capitalize" }]}>{post.platform}</Text>
          </View>
        </View>

        {!analysis ? (
          <TouchableOpacity
            style={styles.analyzeBtn}
            testID="analyze-btn"
            onPress={runAnalyze}
            disabled={analyzing}
          >
            {analyzing ? (
              <View testID="analysis-loading" style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <ActivityIndicator color={COLORS.white} />
                <Text style={styles.analyzeBtnTxt}>{t("analyzing")}</Text>
              </View>
            ) : (
              <>
                <Ionicons name="sparkles" size={16} color={COLORS.white} />
                <Text style={styles.analyzeBtnTxt}>{t("analyze")}</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.analysisCard} testID="analysis-result">
            <View style={[styles.row, isRTL && styles.rowRev, { justifyContent: "space-between" }]}>
              <Text style={styles.analysisTitle}>{t("summary")}</Text>
              <Text style={styles.analysisScore}>
                {analysis.sentiment} · {(analysis.score * 100).toFixed(0)}
              </Text>
            </View>
            <Text style={[styles.analysisTxt, isRTL && styles.rtl]}>
              {lang === "ar" ? analysis.summary_ar : analysis.summary_en}
            </Text>
            <Text style={[styles.analysisTitle, { marginTop: SPACING.md }]}>{t("key_points")}</Text>
            {analysis.key_points.map((kp, i) => (
              <View key={i} style={styles.kpRow}>
                <View style={styles.kpDot} />
                <Text style={styles.kpTxt}>{kp}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  rowRev: { flexDirection: "row-reverse" },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  backTxt: { color: COLORS.white, fontWeight: "700", fontSize: 14 },
  scroll: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xl },
  row: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: COLORS.bgCard,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  author: { color: COLORS.white, fontSize: 16, fontWeight: "800" },
  handle: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  rtl: { textAlign: "right", writingDirection: "rtl" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm, borderWidth: 1 },
  badgeTxt: { fontSize: 10, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  content: { color: COLORS.white, fontSize: 18, lineHeight: 28, fontWeight: "500" },
  tagPill: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: COLORS.bgElevated, borderRadius: RADIUS.sm, borderWidth: 1, borderColor: COLORS.border },
  tagPillTxt: { color: COLORS.greenBright, fontSize: 12, fontWeight: "700" },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaLbl: { color: COLORS.textMuted, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, textTransform: "uppercase" },
  metaVal: { color: COLORS.white, fontSize: 18, fontWeight: "800", marginTop: 4 },
  analyzeBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.green,
    paddingVertical: 16,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  analyzeBtnTxt: { color: COLORS.white, fontWeight: "800", fontSize: 14, letterSpacing: 0.5 },
  analysisCard: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.bgElevated,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.greenBright,
  },
  analysisTitle: { color: COLORS.greenBright, fontSize: 11, fontWeight: "800", letterSpacing: 1.5, textTransform: "uppercase" },
  analysisScore: { color: COLORS.white, fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  analysisTxt: { color: COLORS.white, fontSize: 15, lineHeight: 22, marginTop: SPACING.sm },
  kpRow: { flexDirection: "row", alignItems: "flex-start", gap: SPACING.sm, marginTop: SPACING.sm },
  kpDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.greenBright, marginTop: 7 },
  kpTxt: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 20, flex: 1 },
});
