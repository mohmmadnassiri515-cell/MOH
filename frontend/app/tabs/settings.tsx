import React from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/auth";
import { useVitals } from "../../src/vitals";
import { C } from "../../src/theme";

export default function SettingsTab() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isStreaming, startStream, stopStream } = useVitals();

  const confirmLogout = () => {
    Alert.alert("تسجيل الخروج", "هل أنت متأكد من تسجيل الخروج؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "خروج",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/auth/login");
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} testID="settings-screen">
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>الإعدادات</Text>

        {/* User card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0) || "?"}</Text>
          </View>
          <View style={{ flex: 1, marginEnd: 12 }}>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
        </View>

        <Section title="الأجهزة والاتصال">
          <Row
            icon="watch"
            label="بث الساعة الذكية"
            description={isStreaming ? "نشط - البيانات تُرسل كل ثانيتين" : "متوقف"}
            right={
              <Switch
                testID="toggle-streaming"
                value={isStreaming}
                onValueChange={(v) => (v ? startStream() : stopStream())}
                trackColor={{ false: C.border, true: C.primary }}
                thumbColor={C.white}
              />
            }
          />
          <Row
            icon="bluetooth"
            label="إقران جهاز جديد"
            description="البحث عن ساعات متاحة"
            onPress={() => Alert.alert("قريباً", "البحث عن الأجهزة القريبة سيكون متاحاً في الإصدار القادم")}
          />
        </Section>

        <Section title="الملف الطبي وجهة الطوارئ">
          <Row
            icon="document-text"
            label="تعديل الملف الطبي"
            description="الحساسية، الأدوية، الأمراض المزمنة"
            onPress={() => router.push("/auth/medical-setup")}
            testID="go-edit-medical"
          />
          <Row
            icon="call"
            label="رقم الطوارئ"
            description="الرقم الذي يُرسل إليه التنبيه تلقائياً"
            onPress={() => router.push("/auth/medical-setup")}
          />
        </Section>

        <Section title="الخصوصية والحماية">
          <Row
            icon="shield-checkmark"
            label="تشفير البيانات الحساسة"
            description="AES-256 للحقول الطبية"
            right={<Badge text="مفعّل" color={C.success} />}
          />
          <Row
            icon="key"
            label="جلسة آمنة"
            description="مخزّنة في Keychain/Keystore"
            right={<Badge text="نشط" color={C.success} />}
          />
          <Row
            icon="lock-closed"
            label="كلمات المرور"
            description="bcrypt مع salt فريد"
            right={<Badge text="نشط" color={C.success} />}
          />
        </Section>

        <Section title="التنبيهات">
          <Row
            icon="warning"
            label="كشف التدهور التلقائي"
            description="ينشط عند خروج القياسات عن المعدل الآمن"
            right={<Badge text="مفعّل" color={C.primary} />}
          />
          <Row
            icon="location"
            label="مشاركة الموقع عند الطوارئ"
            description="يُرسل موقعك عند تفعيل زر SOS"
            right={<Badge text="مفعّل" color={C.primary} />}
          />
        </Section>

        <Section title="حول التطبيق">
          <Row icon="information-circle" label="إصدار التطبيق" right={<Text style={styles.valueText}>1.0.0</Text>} />
          <Row icon="medkit" label="نبض الحياة" description="نظام إنقاذ حياة متكامل" />
        </Section>

        <TouchableOpacity style={styles.logoutBtn} onPress={confirmLogout} testID="logout-btn">
          <Ionicons name="log-out-outline" size={22} color={C.sosRed} />
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </TouchableOpacity>

        <Text style={styles.tagline}>💚 كل ثانية تفرق في إنقاذ حياة</Text>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: any) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Row({ icon, label, description, right, onPress, testID }: any) {
  const content = (
    <>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={18} color={C.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        {description && <Text style={styles.rowDesc}>{description}</Text>}
      </View>
      {right ? right : onPress ? <Ionicons name="chevron-back" size={18} color={C.textMuted} /> : null}
    </>
  );
  if (onPress) {
    return (
      <TouchableOpacity testID={testID} style={styles.row} onPress={onPress}>
        {content}
      </TouchableOpacity>
    );
  }
  return <View style={styles.row}>{content}</View>;
}

function Badge({ text, color }: { text: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 20 },
  title: { color: C.white, fontSize: 26, fontWeight: "800", marginBottom: 16, textAlign: "right" },
  userCard: {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row-reverse",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 18,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.surfaceElevated,
    borderWidth: 2,
    borderColor: C.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: C.primary, fontSize: 24, fontWeight: "800" },
  userName: { color: C.white, fontSize: 17, fontWeight: "800", textAlign: "right" },
  userEmail: { color: C.textMuted, fontSize: 13, marginTop: 2, textAlign: "right" },
  section: { marginBottom: 18 },
  sectionTitle: {
    color: C.textMuted,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
    marginBottom: 8,
    paddingEnd: 4,
    letterSpacing: 0.3,
  },
  sectionBody: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    padding: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: C.surfaceElevated,
    justifyContent: "center",
    alignItems: "center",
  },
  rowLabel: { color: C.white, fontSize: 15, fontWeight: "700", textAlign: "right" },
  rowDesc: { color: C.textMuted, fontSize: 12, marginTop: 2, textAlign: "right" },
  valueText: { color: C.white, fontWeight: "700" },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: { fontSize: 11, fontWeight: "800" },
  logoutBtn: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.sosRed,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 10,
  },
  logoutText: { color: C.sosRed, fontSize: 16, fontWeight: "800" },
  tagline: {
    color: C.textDim,
    fontSize: 13,
    textAlign: "center",
    marginTop: 20,
    fontWeight: "600",
  },
});
