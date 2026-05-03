import React, { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Button, Input } from "../../src/ui";
import { COLORS, FONTS, SPACING } from "../../src/theme";
import { useAuth } from "../../src/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const router = useRouter();

  const handle = async () => {
    if (!email || !password) { setError("يرجى إدخال البريد وكلمة المرور"); return; }
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/" as any);
    } catch (e: any) {
      const d = e.response?.data?.detail;
      setError(typeof d === "string" ? d : "فشل تسجيل الدخول");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.c}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoText}>رونق</Text>
              <Text style={styles.logoSub}>Beauty</Text>
            </View>
            <Text style={styles.title}>أهلاً بعودتك</Text>
            <Text style={styles.subtitle}>سجلي الدخول إلى حسابك</Text>
          </View>

          <View style={styles.form}>
            <Input label="البريد الإلكتروني" value={email} onChangeText={setEmail} placeholder="example@email.com" keyboardType="email-address" testID="login-email" />
            <Input label="كلمة المرور" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry testID="login-password" />
            {error ? <Text style={styles.err}>{error}</Text> : null}
            <Button title="تسجيل الدخول" onPress={handle} loading={loading} testID="login-submit" style={{ marginTop: SPACING.md }} />

            <View style={styles.divider} />

            <View style={styles.footer}>
              <Text style={styles.footerText}>ليس لديك حساب؟</Text>
              <TouchableOpacity onPress={() => router.push("/(auth)/register" as any)} testID="goto-register">
                <Text style={styles.link}>إنشاء حساب جديد</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.adminHint}>
              <Ionicons name="information-circle-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.hintText}>حساب المسؤول: admin@rawnaq.com / admin123</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingTop: SPACING.xl },
  logoWrap: { alignItems: "center", marginBottom: SPACING.xl },
  logoCircle: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: COLORS.accent,
    marginBottom: SPACING.md,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8,
  },
  logoText: { color: "#fff", fontSize: 28, fontWeight: "900", letterSpacing: 1 },
  logoSub: { color: COLORS.accent, fontSize: 12, fontWeight: "700", letterSpacing: 3, marginTop: 2 },
  title: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary, marginTop: SPACING.md },
  subtitle: { fontSize: FONTS.size.md, color: COLORS.textSecondary, marginTop: 4 },
  form: { width: "100%" },
  err: { color: COLORS.destructive, fontSize: FONTS.size.sm, textAlign: "right", marginBottom: SPACING.sm },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: SPACING.lg },
  footer: { flexDirection: "row-reverse", justifyContent: "center", alignItems: "center", gap: 6 },
  footerText: { color: COLORS.textSecondary, fontSize: FONTS.size.md },
  link: { color: COLORS.primary, fontWeight: "700", fontSize: FONTS.size.md },
  adminHint: { flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", marginTop: SPACING.lg, gap: 4 },
  hintText: { color: COLORS.textSecondary, fontSize: FONTS.size.xs },
});
