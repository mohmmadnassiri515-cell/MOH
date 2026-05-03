import React, { useEffect, useState } from "react";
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
import { COLORS, FONTS, SPACING, RADIUS } from "../src/theme";
import { Button, Input } from "../src/ui";
import { useAuth, apiErrorMessage } from "../src/auth";
import { api } from "../src/api";
import { categoryIonIcon } from "../src/utils";

type Category = { id: string; name_ar: string; name_en: string; icon: string };

export default function Register() {
  const router = useRouter();
  const { role: roleParam } = useLocalSearchParams<{ role?: string }>();
  const role = (roleParam === "technician" ? "technician" : "customer") as "technician" | "customer";
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("بغداد");
  const [bio, setBio] = useState("");
  const [exp, setExp] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (role === "technician") {
      api.get("/categories").then(({ data }) => setCategories(data)).catch(() => {});
    }
  }, [role]);

  async function submit() {
    if (!name || !phone || !password) {
      Alert.alert("تنبيه", "يرجى إكمال جميع الحقول");
      return;
    }
    if (role === "technician" && !categoryId) {
      Alert.alert("تنبيه", "يرجى اختيار تخصصك");
      return;
    }
    try {
      setLoading(true);
      const u = await register({
        name,
        phone,
        password,
        role,
        city: city || undefined,
        bio: bio || undefined,
        experience_years: Number(exp) || 0,
        category_id: categoryId || undefined,
      });
      if (u.role === "technician") router.replace("/(technician)/dashboard");
      else router.replace("/(customer)/home");
    } catch (e: any) {
      Alert.alert("فشل التسجيل", apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} style={styles.back} testID="register-back">
            <Ionicons name="chevron-forward" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <Text style={styles.title}>
            {role === "technician" ? "انضم كفني" : "إنشاء حساب زبون"}
          </Text>
          <Text style={styles.subtitle}>
            {role === "technician"
              ? "احصل على طلبات فورية وطور دخلك"
              : "اطلب خدمة محترفة خلال ثوانٍ"}
          </Text>

          <View style={{ gap: SPACING.md, marginTop: SPACING.lg }}>
            <Input
              testID="reg-name"
              value={name}
              onChangeText={setName}
              placeholder="الاسم الكامل"
              icon="person"
            />
            <Input
              testID="reg-phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="رقم الهاتف"
              keyboardType="phone-pad"
              icon="call"
            />
            <Input
              testID="reg-password"
              value={password}
              onChangeText={setPassword}
              placeholder="كلمة المرور"
              secureTextEntry
              icon="lock-closed"
            />

            {role === "technician" && (
              <>
                <Input
                  testID="reg-city"
                  value={city}
                  onChangeText={setCity}
                  placeholder="المدينة"
                  icon="location"
                />
                <Input
                  testID="reg-exp"
                  value={exp}
                  onChangeText={setExp}
                  placeholder="سنوات الخبرة"
                  keyboardType="number-pad"
                  icon="ribbon"
                />
                <Input
                  testID="reg-bio"
                  value={bio}
                  onChangeText={setBio}
                  placeholder="نبذة عنك (اختياري)"
                  multiline
                  maxLength={300}
                />

                <Text style={styles.sectionLabel}>اختر تخصصك</Text>
                <View style={styles.catGrid}>
                  {categories.map((c) => {
                    const active = categoryId === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        testID={`reg-cat-${c.name_en.toLowerCase()}`}
                        onPress={() => setCategoryId(c.id)}
                        style={[
                          styles.catCard,
                          active && { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
                        ]}
                      >
                        <Ionicons
                          name={categoryIonIcon(c.icon)}
                          size={22}
                          color={active ? COLORS.gold : COLORS.primary}
                        />
                        <Text
                          style={[
                            styles.catLabel,
                            { color: active ? COLORS.textInverse : COLORS.textPrimary },
                          ]}
                        >
                          {c.name_ar}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <Button testID="reg-submit" label="إنشاء حساب" onPress={submit} loading={loading} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginStart: -8 },
  title: { fontFamily: FONTS.h1, fontSize: 28, color: COLORS.textPrimary, marginTop: SPACING.md },
  subtitle: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textSecondary, marginTop: 6 },
  sectionLabel: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 14, marginTop: SPACING.sm },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  catCard: {
    width: "31%",
    paddingVertical: SPACING.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    gap: 6,
  },
  catLabel: { fontFamily: FONTS.bodyMedium, fontSize: 12 },
});
