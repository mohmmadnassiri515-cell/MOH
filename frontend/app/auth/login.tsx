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

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    setErr("");
    if (!email || !password) {
      setErr("الرجاء تعبئة البريد وكلمة المرور");
      return;
    }
    setLoading(true);
    try {
      const u = await login(email.trim(), password);
      if (!u.medical_profile_completed) router.replace("/auth/medical-setup");
      else router.replace("/tabs/home");
    } catch (e) {
      setErr(extractError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} testID="login-screen">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Image source={{ uri: LOGO }} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>أهلاً بعودتك</Text>
          <Text style={styles.subtitle}>سجّل الدخول لمتابعة مراقبة صحتك</Text>

          <View style={styles.field}>
            <Ionicons name="mail-outline" size={20} color={C.textMuted} />
            <TextInput
              testID="login-email-input"
              style={styles.input}
              placeholder="البريد الإلكتروني"
              placeholderTextColor={C.textDim}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.field}>
            <Ionicons name="lock-closed-outline" size={20} color={C.textMuted} />
            <TextInput
              testID="login-password-input"
              style={styles.input}
              placeholder="كلمة المرور"
              placeholderTextColor={C.textDim}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPw}
            />
            <TouchableOpacity onPress={() => setShowPw((v) => !v)} testID="toggle-password-visibility">
              <Ionicons name={showPw ? "eye-off-outline" : "eye-outline"} size={20} color={C.textMuted} />
            </TouchableOpacity>
          </View>

          {err ? (
            <Text style={styles.error} testID="login-error">
              {err}
            </Text>
          ) : null}

          <TouchableOpacity
            testID="login-submit-button"
            style={[styles.button, loading && { opacity: 0.7 }]}
            onPress={submit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={C.bg} />
            ) : (
              <Text style={styles.buttonText}>تسجيل الدخول</Text>
            )}
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.muted}>ليس لديك حساب؟ </Text>
            <Link href="/auth/register" asChild>
              <TouchableOpacity testID="go-to-register">
                <Text style={styles.link}>أنشئ حساباً</Text>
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
  container: { padding: 24, paddingTop: 24, alignItems: "center" },
  logo: { width: 120, height: 120, borderRadius: 24, marginTop: 8 },
  title: { color: C.white, fontSize: 28, fontWeight: "800", marginTop: 20, textAlign: "center" },
  subtitle: { color: C.textMuted, fontSize: 15, marginTop: 6, marginBottom: 28, textAlign: "center" },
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
    marginBottom: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    color: C.white,
    fontSize: 16,
    textAlign: "right",
    paddingVertical: 0,
  },
  button: {
    backgroundColor: C.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    width: "100%",
    marginTop: 8,
    shadowColor: C.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  buttonText: { color: C.bg, fontSize: 17, fontWeight: "800" },
  switchRow: { flexDirection: "row-reverse", marginTop: 22 },
  muted: { color: C.textMuted, fontSize: 14 },
  link: { color: C.primary, fontSize: 14, fontWeight: "700" },
  error: {
    color: C.sosRed,
    marginBottom: 10,
    textAlign: "right",
    width: "100%",
    fontSize: 14,
  },
});
