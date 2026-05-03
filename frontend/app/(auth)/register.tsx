import React, { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Input } from "../../src/ui";
import { COLORS, FONTS, SPACING } from "../../src/theme";
import { useAuth } from "../../src/AuthContext";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register } = useAuth();
  const router = useRouter();

  const handle = async () => {
    if (!name || !email || !password) { setError("يرجى ملء جميع الحقول"); return; }
    if (password.length < 6) { setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل"); return; }
    setError("");
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.replace("/" as any);
    } catch (e: any) {
      const d = e.response?.data?.detail;
      setError(typeof d === "string" ? d : "فشل التسجيل");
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
            <Text style={styles.title}>إنشاء حساب</Text>
            <Text style={styles.subtitle}>انضمي إلى عائلة رونق بيوتي</Text>
          </View>
          <View style={styles.form}>
            <Input label="الاسم الكامل" value={name} onChangeText={setName} placeholder="اسمك الكامل" testID="reg-name" />
            <Input label="البريد الإلكتروني" value={email} onChangeText={setEmail} placeholder="example@email.com" keyboardType="email-address" testID="reg-email" />
            <Input label="كلمة المرور" value={password} onChangeText={setPassword} placeholder="6 أحرف على الأقل" secureTextEntry testID="reg-password" />
            {error ? <Text style={styles.err}>{error}</Text> : null}
            <Button title="إنشاء الحساب" onPress={handle} loading={loading} testID="reg-submit" style={{ marginTop: SPACING.md }} />
            <View style={styles.footer}>
              <Text style={styles.footerText}>لديك حساب؟</Text>
              <TouchableOpacity onPress={() => router.replace("/(auth)/login" as any)}>
                <Text style={styles.link}>تسجيل الدخول</Text>
              </TouchableOpacity>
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
  logoWrap: { alignItems: "center", marginBottom: SPACING.lg },
  logoCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: COLORS.primary, alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: COLORS.accent, marginBottom: SPACING.md,
  },
  logoText: { color: "#fff", fontSize: 24, fontWeight: "900" },
  logoSub: { color: COLORS.accent, fontSize: 10, fontWeight: "700", letterSpacing: 2 },
  title: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary, marginTop: SPACING.sm },
  subtitle: { fontSize: FONTS.size.md, color: COLORS.textSecondary, marginTop: 4 },
  form: { width: "100%" },
  err: { color: COLORS.destructive, fontSize: FONTS.size.sm, textAlign: "right", marginBottom: SPACING.sm },
  footer: { flexDirection: "row-reverse", justifyContent: "center", alignItems: "center", gap: 6, marginTop: SPACING.lg },
  footerText: { color: COLORS.textSecondary, fontSize: FONTS.size.md },
  link: { color: COLORS.primary, fontWeight: "700", fontSize: FONTS.size.md },
});
