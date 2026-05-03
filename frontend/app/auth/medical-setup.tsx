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
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, extractError } from "../../src/api";
import { useAuth } from "../../src/auth";
import { C } from "../../src/theme";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function MedicalSetupScreen() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({
    date_of_birth: "",
    gender: "male",
    blood_type: "",
    height_cm: "",
    weight_kg: "",
    allergies: "",
    medications: "",
    chronic_conditions: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    home_address: "",
  });
  const [saving, setSaving] = useState(false);

  const set = (k: string, v: string) => setForm((s) => ({ ...s, [k]: v }));

  const submit = async () => {
    if (!form.emergency_contact_name.trim() || !form.emergency_contact_phone.trim()) {
      Alert.alert("تنبيه", "رقم الطوارئ واسم جهة الاتصال مطلوبان للإنقاذ السريع");
      return;
    }
    if (!form.blood_type) {
      Alert.alert("تنبيه", "الرجاء اختيار فصيلة الدم");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        date_of_birth: form.date_of_birth || undefined,
        gender: form.gender,
        blood_type: form.blood_type,
        height_cm: form.height_cm ? parseInt(form.height_cm) : undefined,
        weight_kg: form.weight_kg ? parseInt(form.weight_kg) : undefined,
        allergies: form.allergies
          ? form.allergies.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        medications: form.medications
          ? form.medications.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        chronic_conditions: form.chronic_conditions
          ? form.chronic_conditions.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        emergency_contact_name: form.emergency_contact_name.trim(),
        emergency_contact_phone: form.emergency_contact_phone.trim(),
        home_address: form.home_address.trim() || undefined,
        bpm_min: 50,
        bpm_max: 130,
        spo2_min: 92,
        temp_max: 38.5,
      };
      await api.post("/medical-profile", payload);
      await refresh();
      router.replace("/tabs/home");
    } catch (e) {
      Alert.alert("خطأ", extractError(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} testID="medical-setup-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Ionicons name="medical" size={32} color={C.primary} />
            <Text style={styles.title}>ملفك الطبي</Text>
            <Text style={styles.subtitle}>
              أهلاً {user?.name}، نحتاج هذه المعلومات لإنقاذك بسرعة عند الطوارئ
            </Text>
          </View>

          <Section title="🚨 جهة الاتصال للطوارئ" highlight>
            <Input
              testID="ms-ec-name"
              label="اسم جهة الاتصال"
              value={form.emergency_contact_name}
              onChange={(v) => set("emergency_contact_name", v)}
              placeholder="مثال: أحمد (الأخ)"
            />
            <Input
              testID="ms-ec-phone"
              label="رقم هاتف الطوارئ"
              value={form.emergency_contact_phone}
              onChange={(v) => set("emergency_contact_phone", v)}
              placeholder="+966..."
              keyboardType="phone-pad"
            />
          </Section>

          <Section title="المعلومات الأساسية">
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>الجنس</Text>
                <View style={styles.segmentRow}>
                  {[
                    { k: "male", t: "ذكر" },
                    { k: "female", t: "أنثى" },
                  ].map((g) => (
                    <TouchableOpacity
                      key={g.k}
                      testID={`ms-gender-${g.k}`}
                      style={[styles.segment, form.gender === g.k && styles.segmentActive]}
                      onPress={() => set("gender", g.k)}
                    >
                      <Text
                        style={[styles.segmentText, form.gender === g.k && styles.segmentTextActive]}
                      >
                        {g.t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <Input
              testID="ms-dob"
              label="تاريخ الميلاد"
              value={form.date_of_birth}
              onChange={(v) => set("date_of_birth", v)}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.label}>فصيلة الدم</Text>
            <View style={styles.bloodGrid}>
              {BLOOD_TYPES.map((bt) => (
                <TouchableOpacity
                  key={bt}
                  testID={`ms-blood-${bt}`}
                  style={[styles.bloodChip, form.blood_type === bt && styles.bloodChipActive]}
                  onPress={() => set("blood_type", bt)}
                >
                  <Text
                    style={[styles.bloodChipText, form.blood_type === bt && styles.bloodChipTextActive]}
                  >
                    {bt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Input
                  testID="ms-height"
                  label="الطول (سم)"
                  value={form.height_cm}
                  onChange={(v) => set("height_cm", v)}
                  placeholder="170"
                  keyboardType="number-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  testID="ms-weight"
                  label="الوزن (كج)"
                  value={form.weight_kg}
                  onChange={(v) => set("weight_kg", v)}
                  placeholder="72"
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </Section>

          <Section title="المعلومات الطبية">
            <Input
              testID="ms-allergies"
              label="الحساسية (مفصولة بفواصل)"
              value={form.allergies}
              onChange={(v) => set("allergies", v)}
              placeholder="مثال: البنسلين, الفول السوداني"
            />
            <Input
              testID="ms-medications"
              label="الأدوية الحالية"
              value={form.medications}
              onChange={(v) => set("medications", v)}
              placeholder="مثال: أسبرين 100, ميتفورمين"
            />
            <Input
              testID="ms-conditions"
              label="أمراض مزمنة"
              value={form.chronic_conditions}
              onChange={(v) => set("chronic_conditions", v)}
              placeholder="مثال: ضغط, سكري"
            />
            <Input
              testID="ms-address"
              label="عنوان المنزل"
              value={form.home_address}
              onChange={(v) => set("home_address", v)}
              placeholder="الشارع، الحي، المدينة"
            />
          </Section>

          <TouchableOpacity
            testID="ms-submit"
            style={[styles.button, saving && { opacity: 0.7 }]}
            onPress={submit}
            disabled={saving}
          >
            {saving ? <ActivityIndicator color={C.bg} /> : <Text style={styles.buttonText}>حفظ والمتابعة</Text>}
          </TouchableOpacity>
          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Section({ title, children, highlight }: any) {
  return (
    <View style={[styles.section, highlight && { borderColor: C.sosRed, backgroundColor: "#1A0E11" }]}>
      <Text style={[styles.sectionTitle, highlight && { color: C.sosRed }]}>{title}</Text>
      {children}
    </View>
  );
}

function Input({ label, value, onChange, placeholder, keyboardType, testID }: any) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={C.textDim}
        keyboardType={keyboardType || "default"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 20 },
  header: { alignItems: "center", marginBottom: 20, marginTop: 4 },
  title: { color: C.white, fontSize: 26, fontWeight: "800", marginTop: 8 },
  subtitle: { color: C.textMuted, fontSize: 14, marginTop: 6, textAlign: "center", lineHeight: 20 },
  section: {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionTitle: { color: C.white, fontSize: 17, fontWeight: "700", marginBottom: 14, textAlign: "right" },
  label: { color: C.textMuted, fontSize: 13, marginBottom: 6, textAlign: "right", fontWeight: "600" },
  input: {
    backgroundColor: C.surfaceElevated,
    color: C.white,
    fontSize: 15,
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: C.border,
    textAlign: "right",
  },
  row: { flexDirection: "row-reverse", gap: 10 },
  segmentRow: { flexDirection: "row-reverse", gap: 8, marginBottom: 12 },
  segment: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
  },
  segmentActive: { backgroundColor: C.primary, borderColor: C.primary },
  segmentText: { color: C.textMuted, fontWeight: "700" },
  segmentTextActive: { color: C.bg },
  bloodGrid: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  bloodChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.border,
    minWidth: 56,
    alignItems: "center",
  },
  bloodChipActive: { backgroundColor: C.sosRed, borderColor: C.sosRed },
  bloodChipText: { color: C.textMuted, fontWeight: "700" },
  bloodChipTextActive: { color: C.white },
  button: {
    backgroundColor: C.primary,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
    shadowColor: C.primary,
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
  },
  buttonText: { color: C.bg, fontSize: 17, fontWeight: "800" },
});
