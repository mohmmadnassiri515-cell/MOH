import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from "react-native";
import { COLORS, SPACING, RADIUS, FONTS, SHADOWS } from "./theme";
import { Ionicons } from "@expo/vector-icons";

export function Button({
  label,
  onPress,
  variant = "primary",
  loading,
  disabled,
  icon,
  testID,
  style,
  small,
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "gold" | "ghost" | "danger";
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  testID?: string;
  style?: ViewStyle;
  small?: boolean;
}) {
  const palette: Record<string, { bg: string; fg: string; border?: string }> = {
    primary: { bg: COLORS.primary, fg: COLORS.textInverse },
    secondary: { bg: "transparent", fg: COLORS.primary, border: COLORS.border },
    gold: { bg: COLORS.gold, fg: COLORS.primaryDark },
    ghost: { bg: "transparent", fg: COLORS.primary },
    danger: { bg: COLORS.error, fg: COLORS.textInverse },
  };
  const c = palette[variant];
  const disable = disabled || loading;
  return (
    <TouchableOpacity
      testID={testID}
      onPress={disable ? undefined : onPress}
      activeOpacity={0.85}
      style={[
        styles.btn,
        {
          backgroundColor: c.bg,
          borderColor: c.border || "transparent",
          borderWidth: c.border ? 1 : 0,
          opacity: disable ? 0.6 : 1,
          height: small ? 44 : 56,
          paddingHorizontal: small ? SPACING.md : SPACING.lg,
        },
        variant === "primary" || variant === "gold" ? SHADOWS.sm : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
          {icon && <Ionicons name={icon} size={small ? 18 : 20} color={c.fg} />}
          <Text style={[styles.btnText, { color: c.fg, fontSize: small ? 14 : 16 }]}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function Card({ children, style, testID }: { children: React.ReactNode; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={testID} style={[styles.card, style]}>
      {children}
    </View>
  );
}

export function Section({ title, right, children, testID }: any) {
  return (
    <View style={{ marginTop: SPACING.lg }} testID={testID}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Avatar({ uri, name, size = 48 }: { uri?: string | null; name?: string; size?: number }) {
  const initials = (name || "؟")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  const src = uri && uri.length > 0 ? (uri.startsWith("data:") ? uri : `data:image/jpeg;base64,${uri}`) : null;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return (
      // We'll use RN Image import via consumer; simpler: render Image as dynamic require isn't needed. Use RN Image here.
      <RNAvatarImage uri={src} size={size} />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: COLORS.primaryLight,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: COLORS.textInverse, fontFamily: FONTS.bodyBold, fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}

// Needs to be imported here without circular — use RN Image directly
import { Image as RNImage } from "react-native";
function RNAvatarImage({ uri, size }: { uri: string; size: number }) {
  return (
    <RNImage
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: COLORS.surfaceAlt }}
    />
  );
}

export function Stars({ value = 0, size = 14 }: { value?: number; size?: number }) {
  const v = Math.round((value || 0) * 2) / 2;
  const arr = [1, 2, 3, 4, 5];
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {arr.map((i) => {
        const name = v >= i ? "star" : v >= i - 0.5 ? "star-half" : "star-outline";
        return <Ionicons key={i} name={name as any} size={size} color={COLORS.gold} />;
      })}
    </View>
  );
}

export function VerifiedBadge({ size = 14 }: { size?: number }) {
  return (
    <View style={styles.verifiedBadge} testID="verified-badge">
      <Ionicons name="shield-checkmark" size={size} color={COLORS.primaryDark} />
      <Text style={styles.verifiedText}>موثق</Text>
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
  testID,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      testID={testID}
      style={[
        styles.chip,
        { backgroundColor: active ? COLORS.primary : COLORS.surfaceAlt },
      ]}
    >
      {icon && (
        <Ionicons name={icon} size={16} color={active ? COLORS.textInverse : COLORS.primary} style={{ marginEnd: 6 }} />
      )}
      <Text style={[styles.chipText, { color: active ? COLORS.textInverse : COLORS.primary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Input({
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  icon,
  testID,
  multiline,
  maxLength,
}: any) {
  const [focus, setFocus] = React.useState(false);
  return (
    <View
      style={[
        styles.input,
        {
          borderColor: focus ? COLORS.primary : COLORS.border,
          borderWidth: focus ? 2 : 1,
          height: multiline ? 120 : 56,
          alignItems: multiline ? "flex-start" : "center",
          paddingVertical: multiline ? SPACING.sm : 0,
        },
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={COLORS.textSecondary} style={{ marginEnd: SPACING.sm }} />}
      <RNTextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textDisabled}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        maxLength={maxLength}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          flex: 1,
          color: COLORS.textPrimary,
          fontFamily: FONTS.body,
          fontSize: 16,
          textAlign: "right",
          writingDirection: "rtl",
        }}
      />
    </View>
  );
}

import { TextInput as RNTextInput } from "react-native";

const styles = StyleSheet.create({
  btn: {
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { fontFamily: FONTS.bodyBold },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.xs,
  },
  sectionTitle: { fontFamily: FONTS.h3, color: COLORS.textPrimary, fontSize: 18 },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gold,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    gap: 4,
  },
  verifiedText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.primaryDark },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  chipText: { fontFamily: FONTS.bodyMedium, fontSize: 14 },
  input: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
});
