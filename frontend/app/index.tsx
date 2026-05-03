import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "../src/i18n";
import { COLORS, SPACING, RADIUS } from "../src/theme";
import LanguageToggle from "../src/LanguageToggle";

const BG = "https://images.unsplash.com/photo-1737314417180-63bf5f60714e?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80";

export default function Landing() {
  const { t, isRTL } = useI18n();
  const router = useRouter();

  useEffect(() => {
    // Auto-advance after 2.5s but also respond to CTA
  }, []);

  return (
    <View style={styles.root} testID="landing-root">
      <ImageBackground source={{ uri: BG }} style={styles.bg} resizeMode="cover">
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
          <View style={[styles.header, isRTL && styles.rowRev]}>
            <View style={styles.logoWrap}>
              <View style={styles.logoSquareRed} />
              <View style={styles.logoSquareWhite} />
              <View style={styles.logoSquareGreen} />
            </View>
            <LanguageToggle />
          </View>

          <View style={styles.middle}>
            <Text style={styles.kicker} testID="landing-kicker">
              {isRTL ? "منصة استخبارات اجتماعية" : "SOCIAL INTELLIGENCE PLATFORM"}
            </Text>
            <Text style={[styles.title, isRTL && styles.rtlText]} testID="landing-title">
              {t("app_name")}
            </Text>
            <Text style={[styles.sub, isRTL && styles.rtlText]} testID="landing-sub">
              {t("tagline")}
            </Text>
            <Text style={[styles.desc, isRTL && styles.rtlText]}>
              {isRTL
                ? "نحلل محادثات الشبكات الاجتماعية حول العراق باستخدام الذكاء الاصطناعي لنرسم مستقبلاً أوضح."
                : "We analyze social conversations about Iraq with AI to surface trends, sentiment, and a clearer future."}
            </Text>
          </View>

          <TouchableOpacity
            testID="landing-enter-btn"
            style={styles.cta}
            onPress={() => router.replace("/(tabs)/feed")}
          >
            <Text style={styles.ctaTxt}>
              {isRTL ? "ابدأ الاستكشاف ←" : "Enter Dashboard →"}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  bg: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(10,10,10,0.82)" },
  safe: { flex: 1, paddingHorizontal: SPACING.lg, justifyContent: "space-between" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: SPACING.sm,
  },
  rowRev: { flexDirection: "row-reverse" },
  logoWrap: { flexDirection: "row", gap: 3 },
  logoSquareRed: { width: 10, height: 24, backgroundColor: COLORS.red },
  logoSquareWhite: { width: 10, height: 24, backgroundColor: COLORS.white },
  logoSquareGreen: { width: 10, height: 24, backgroundColor: COLORS.green },
  middle: { flex: 1, justifyContent: "center" },
  kicker: {
    color: COLORS.greenBright,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 3,
    marginBottom: SPACING.md,
  },
  title: {
    color: COLORS.white,
    fontSize: 56,
    fontWeight: "900",
    letterSpacing: -2,
    lineHeight: 60,
  },
  sub: {
    color: COLORS.textSecondary,
    fontSize: 18,
    marginTop: SPACING.sm,
    fontWeight: "500",
  },
  desc: {
    color: COLORS.textSecondary,
    fontSize: 15,
    marginTop: SPACING.lg,
    lineHeight: 22,
  },
  rtlText: { textAlign: "right", writingDirection: "rtl" },
  cta: {
    backgroundColor: COLORS.green,
    paddingVertical: 18,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  ctaTxt: { color: COLORS.white, fontWeight: "800", fontSize: 16, letterSpacing: 0.5 },
});
