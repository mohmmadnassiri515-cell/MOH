import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, SPACING } from "../src/theme";
import { Button, Input } from "../src/ui";
import { useAuth, apiErrorMessage } from "../src/auth";

export default function Login() {
  const router = useRouter();
  const { role, admin } = useLocalSearchParams<{ role?: string; admin?: string }>();
  const { login } = useAuth();
  const [phone, setPhone] = useState(admin === "1" ? "07700000000" : "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!phone || !password) {
      Alert.alert("تنبيه", "يرجى إدخال رقم الهاتف وكلمة المرور");
      return;
    }
    try {
      setLoading(true);
      const u = await login(phone, password);
      if (u.role === "admin") router.replace("/(admin)");
      else if (u.role === "technician") router.replace("/(technician)/dashboard");
      else router.replace("/(customer)/home");
    } catch (e: any) {
      Alert.alert("فشل تسجيل الدخول", apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const title = admin === "1" ? "دخول الإدارة" : role === "technician" ? "دخول الفني" : "دخول الزبون";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={styles.back} testID="login-back">
            <Ionicons name="chevron-forward" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <View style={styles.hero}>
            <View
              style={[
                styles.heroIcon,
                { backgroundColor: admin === "1" ? COLORS.primary : COLORS.gold },
              ]}
            >
              <Ionicons
                name={admin === "1" ? "shield-checkmark" : "log-in"}
                size={32}
                color={admin === "1" ? COLORS.gold : COLORS.primaryDark}
              />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>مرحباً بعودتك إلى مهن العراق</Text>
          </View>

          <View style={{ gap: SPACING.md }}>
            <Input
              testID="login-phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="رقم الهاتف (مثال: 07701234567)"
              keyboardType="phone-pad"
              icon="call"
            />
            <Input
              testID="login-password"
              value={password}
              onChangeText={setPassword}
              placeholder="كلمة المرور"
              secureTextEntry
              icon="lock-closed"
            />
            <Button testID="login-submit" label="دخول" onPress={submit} loading={loading} />
          </View>

          {admin !== "1" && (
            <View style={styles.footer}>
              <Text style={styles.footerText}>ليس لديك حساب؟</Text>
              <TouchableOpacity
                testID="go-register"
                onPress={() =>
                  router.push({ pathname: "/register", params: { role: role || "customer" } })
                }
              >
                <Text style={styles.footerLink}>إنشاء حساب جديد</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.hint}>
            <Text style={styles.hintTitle}>حسابات تجريبية</Text>
            <Text style={styles.hintItem}>زبون: 07810000001 / test123</Text>
            <Text style={styles.hintItem}>فني: 07810000002 / test123</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl, gap: SPACING.md },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginStart: -8 },
  hero: { alignItems: "center", marginBottom: SPACING.lg },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.md,
  },
  title: { fontFamily: FONTS.h1, fontSize: 26, color: COLORS.textPrimary },
  subtitle: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  footer: { flexDirection: "row", justifyContent: "center", gap: SPACING.sm, marginTop: SPACING.lg },
  footerText: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 14 },
  footerLink: { fontFamily: FONTS.bodyBold, color: COLORS.primary, fontSize: 14 },
  hint: {
    marginTop: SPACING.xl,
    padding: SPACING.md,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hintTitle: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 13, marginBottom: 6 },
  hintItem: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
});
