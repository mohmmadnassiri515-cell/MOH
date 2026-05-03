import React from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ViewStyle } from "react-native";
import { COLORS, RADIUS, FONTS, SPACING } from "./theme";

type BtnProps = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "gold" | "outline";
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
  icon?: React.ReactNode;
  small?: boolean;
};

export const Button = ({ title, onPress, variant = "primary", loading, disabled, testID, style, icon, small }: BtnProps) => {
  const bg = {
    primary: COLORS.primary,
    secondary: COLORS.secondary,
    gold: COLORS.accent,
    outline: "transparent",
  }[variant];
  const color = {
    primary: "#fff",
    secondary: COLORS.primary,
    gold: "#2C1A1D",
    outline: COLORS.primary,
  }[variant];
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.btn,
        { backgroundColor: bg, borderWidth: variant === "outline" ? 1.5 : 0, borderColor: COLORS.primary },
        small && { paddingVertical: 10, paddingHorizontal: 16 },
        (disabled || loading) && { opacity: 0.6 },
        style,
      ]}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <View style={styles.btnRow}>
          {icon}
          <Text style={[styles.btnText, { color }, small && { fontSize: FONTS.size.md }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

type InputProps = {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: any;
  testID?: string;
  label?: string;
  error?: string;
  multiline?: boolean;
  style?: ViewStyle;
};
export const Input = ({ value, onChangeText, placeholder, secureTextEntry, keyboardType, testID, label, error, multiline, style }: InputProps) => (
  <View style={[{ width: "100%", marginBottom: SPACING.md }, style]}>
    {label && <Text style={styles.label}>{label}</Text>}
    <View style={[styles.inputWrap, error && { borderColor: COLORS.destructive }]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        placeholderTextColor={COLORS.textMuted}
        testID={testID}
        multiline={multiline}
        style={{
          fontSize: FONTS.size.md,
          color: COLORS.textPrimary,
          paddingVertical: 12,
          paddingHorizontal: 16,
          textAlign: "right",
          writingDirection: "rtl",
          minHeight: multiline ? 80 : 48,
          textAlignVertical: multiline ? "top" : "center",
        }}
      />
    </View>
    {error && <Text style={styles.errorText}>{error}</Text>}
  </View>
);

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const Badge = ({ text, variant = "gold" }: { text: string; variant?: "gold" | "ruby" | "pink" }) => {
  const bg = variant === "gold" ? COLORS.accent : variant === "ruby" ? COLORS.primary : COLORS.secondary;
  const color = variant === "pink" ? COLORS.primary : "#fff";
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
};

export const SectionHeader = ({ title, onMore, testID }: { title: string; onMore?: () => void; testID?: string }) => (
  <View style={styles.sectionHeader} testID={testID}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {onMore && (
      <TouchableOpacity onPress={onMore}>
        <Text style={styles.sectionMore}>عرض الكل</Text>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: RADIUS.pill,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  btnRow: { flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  btnText: { fontSize: FONTS.size.lg, fontWeight: "700" },
  label: {
    fontSize: FONTS.size.sm,
    color: COLORS.textSecondary,
    marginBottom: 6,
    fontWeight: "600",
    textAlign: "right",
  },
  inputWrap: {
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    overflow: "hidden",
  },
  errorText: {
    fontSize: FONTS.size.xs,
    color: COLORS.destructive,
    marginTop: 4,
    textAlign: "right",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: { fontSize: FONTS.size.xs, fontWeight: "700" },
  sectionHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONTS.size.xl,
    fontWeight: "800",
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  sectionMore: {
    fontSize: FONTS.size.sm,
    color: COLORS.primary,
    fontWeight: "600",
  },
});
