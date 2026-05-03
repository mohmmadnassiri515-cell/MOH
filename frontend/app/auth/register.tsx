import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { useRouter, Link } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../src/auth";
import { extractError } from "../../src/api";
import { C } from "../../src/theme";

const LOGO =
  "https://customer-assets.emergentagent.com/job_9f473893-9b6a-4b8b-a2b3-f8ad0d211a52/artifacts/zolty8wf_IMG_%D9%A2%D9%A0%D9%A2%D9%A6%D9%A0%D9%A5%D9%A0%D9%A3_%D9%A1%D9%A7%D9%A5%D9%A8%D9%A3%D9%A3.png";

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const set = (k: keyof typeof form, v: string) => setForm((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    setErr("");
    if (!form.name || !form.email || !form.phone || !form.password) {
      setErr("الرجاء تعبئة جميع الحقول");
      return;
    }
    if (form.password.length < 6) {
      setErr("كلمة المرور يجب أن تكون 6 خانات على الأقل");
      return;
    }
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.phone.trim(), form.password);
      router.replace("/auth/medical-setup");
    } catch (e) {
      setErr(extractError(e));
    } finally {
      setLoading(false);
    }
  };

  const fields: { key: keyof typeof form; label: string; icon: any; type?: "email" | "phone" | "password" }[] = [
    { key: "name", label: "الاسم الكامل", icon: "person-outline" },
    { key: "email", label: "البريد الإلكتروني", icon: "mail-outline", type: "email" },
    { key: "phone", label: "رقم الهاتف", icon: "call-outline", type: "phone" },
    { key: "password", label: "كلمة المرور (6+ خانات)", icon: "lock-closed-outline", type: "password" },
  ];

  return (
    <SafeAreaView style={styles.safe} testID="register-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Image source={{ uri: LOGO }} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>إنشاء حساب</Text>
          <Text style={styles.subtitle}>ابدأ بحماية حياتك في ثوانٍ</Text>

          {fields.map((f) => (
            <View key={f.key} style={styles.field}>
              <Ionicons name={f.icon} size={20} color={C.textMuted} />
              <TextInput
                testID={`register-${f.key}-input`}
                style={styles.input}
                placeholder={f.label}
                placeholderTextColor={C.textDim}
                value={form[f.key]}
                onChangeText={(v) => set(f.key, v)}
                autoCapitalize={f.type === "email" ? "none" : "words"}
                keyboardType={
                  f.type === "email" ? "email-address" : f.type === "phone" ? "phone-pad" : "default"
                }
                secureTextEntry={f.type === "password"}
              />
            </View>
          ))}

          {err ? (
            <Text style={styles.error} testID="register-error">
              {err}
            </Text>
          ) : null}

          <TouchableOpacity
            testID="register-submit-button"
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={submit}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color={C.bg} /> : <Text style={styles.buttonText}>إنشاء الحساب</Text>}
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.muted}>لديك حساب؟ </Text>
            <Link href="/auth/login" asChild>
              <TouchableOpacity testID="go-to-login">
                <Text style={styles.link}>سجّل الدخول</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 24, paddingTop: 8, alignItems: "center" },
  logo: { width: 100, height: 100, borderRadius: 20 },
  title: { color: C.white, fontSize: 28, fontWeight: "800", marginTop: 16 },
  subtitle: { color: C.textMuted, fontSize: 15, marginTop: 6, marginBottom: 24 },
  field: {
    flexDirection: "row-reverse",
    alignItems: "center",
    backgroundColor: C.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 16,
    height: 56,
    width: "100%",
    marginBottom: 12,
    gap: 10,
  },
  input: { flex: 1, color: C.white, fontSize: 16, textAlign: "right", paddingVertical: 0 },
  button: {
    backgroundColor: C.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    width: "100%",
    marginTop: 10,
    shadowColor: C.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  buttonText: { color: C.bg, fontSize: 17, fontWeight: "800" },
  switchRow: { flexDirection: "row-reverse", marginTop: 22 },
  muted: { color: C.textMuted, fontSize: 14 },
  link: { color: C.primary, fontSize: 14, fontWeight: "700" },
  error: { color: C.sosRed, marginBottom: 8, textAlign: "right", width: "100%", fontSize: 14 },
});
