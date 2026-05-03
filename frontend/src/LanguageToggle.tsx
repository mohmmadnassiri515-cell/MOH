import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useI18n } from "./i18n";
import { COLORS, SPACING, RADIUS } from "./theme";

export default function LanguageToggle() {
  const { lang, setLang } = useI18n();
  return (
    <View style={styles.wrap} testID="language-toggle-container">
      <TouchableOpacity
        testID="language-toggle-en"
        style={[styles.btn, lang === "en" && styles.active]}
        onPress={() => setLang("en")}
      >
        <Text style={[styles.txt, lang === "en" && styles.activeTxt]}>EN</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="language-toggle-ar"
        style={[styles.btn, lang === "ar" && styles.active]}
        onPress={() => setLang("ar")}
      >
        <Text style={[styles.txt, lang === "ar" && styles.activeTxt]}>عربي</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: COLORS.bgElevated,
    borderRadius: RADIUS.lg,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
  },
  active: { backgroundColor: COLORS.green },
  txt: { color: COLORS.textSecondary, fontSize: 12, fontWeight: "700", letterSpacing: 1 },
  activeTxt: { color: COLORS.white },
});
