import React, { useEffect } from "react";
import { View, Text, Image, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../src/auth";
import { C } from "../src/theme";

const LOGO =
  "https://customer-assets.emergentagent.com/job_9f473893-9b6a-4b8b-a2b3-f8ad0d211a52/artifacts/zolty8wf_IMG_%D9%A2%D9%A0%D9%A2%D9%A6%D9%A0%D9%A5%D9%A0%D9%A3_%D9%A1%D9%A7%D9%A5%D9%A8%D9%A3%D9%A3.png";

export default function Index() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => {
      if (!user) router.replace("/auth/login");
      else if (!user.medical_profile_completed) router.replace("/auth/medical-setup");
      else router.replace("/tabs/home");
    }, 1100);
    return () => clearTimeout(t);
  }, [loading, user, router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <Image source={{ uri: LOGO }} style={styles.logo} resizeMode="contain" />
      <Text style={styles.title}>نبض الحياة</Text>
      <Text style={styles.subtitle}>كل ثانية تفرق في إنقاذ حياة</Text>
      <ActivityIndicator size="small" color={C.primary} style={{ marginTop: 32 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logo: { width: 180, height: 180, borderRadius: 32 },
  title: {
    color: C.white,
    fontSize: 34,
    fontWeight: "800",
    marginTop: 24,
    letterSpacing: 0.5,
  },
  subtitle: { color: C.textMuted, fontSize: 16, marginTop: 8, textAlign: "center" },
});
