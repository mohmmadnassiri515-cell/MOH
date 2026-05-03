import React, { useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../src/auth";
import { useVitals } from "../../src/vitals";
import { C } from "../../src/theme";
import PulseHeart from "../../components/PulseHeart";

export default function HomeTab() {
  const { user } = useAuth();
  const router = useRouter();
  const { latest, isStreaming, lastAutoAlert, clearAutoAlert, simulateAnomaly } = useVitals();

  useEffect(() => {
    if (lastAutoAlert) {
      Alert.alert(
        "🚨 تنبيه طارئ",
        `${lastAutoAlert.message}\n\nتم إرسال بلاغ تلقائي لجهة الطوارئ.`,
        [{ text: "حسناً", onPress: clearAutoAlert }],
        { cancelable: false }
      );
    }
  }, [lastAutoAlert, clearAutoAlert]);

  const bpm = latest?.bpm ?? 0;
  const spo2 = latest?.spo2 ?? 0;
  const temp = latest?.temperature ?? 0;
  const steps = latest?.steps ?? 0;
  const bpmCritical = bpm > 130 || (bpm > 0 && bpm < 50);
  const spo2Critical = spo2 > 0 && spo2 < 92;
  const tempCritical = temp > 38.5;

  return (
    <SafeAreaView style={styles.safe} testID="home-screen">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>مرحباً</Text>
            <Text style={styles.name}>{user?.name || "—"}</Text>
          </View>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => router.push("/tabs/vitals")}
            testID="home-bell-btn"
          >
            <Ionicons name="notifications" size={22} color={C.primary} />
          </TouchableOpacity>
        </View>

        {/* Hero: pulsing heart + BPM */}
        <View style={styles.hero} testID="live-pulse-card">
          <View style={styles.heroTop}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>{isStreaming ? "بث مباشر" : "غير متصل"}</Text>
          </View>
          <PulseHeart size={96} bpm={bpm || 72} color={bpmCritical ? C.sosRed : C.sosRed} />
          <Text style={styles.bigNumber}>{bpm || "--"}</Text>
          <Text style={styles.bigUnit}>نبضة/دقيقة</Text>
          <View style={styles.heroStatus}>
            <Ionicons
              name={bpmCritical ? "warning" : "checkmark-circle"}
              size={16}
              color={bpmCritical ? C.sosRed : C.success}
            />
            <Text
              style={[
                styles.heroStatusText,
                { color: bpmCritical ? C.sosRed : C.success },
              ]}
            >
              {bpmCritical ? "خارج النطاق الآمن" : "المعدل طبيعي"}
            </Text>
          </View>
        </View>

        {/* Vital mini cards */}
        <View style={styles.grid}>
          <MiniVital
            icon="water"
            label="الأكسجين"
            value={spo2 ? `${spo2}%` : "--"}
            critical={spo2Critical}
            color="#4FACFE"
            testID="vital-spo2"
          />
          <MiniVital
            icon="thermometer"
            label="الحرارة"
            value={temp ? `${temp.toFixed(1)}°` : "--"}
            critical={tempCritical}
            color="#F59E0B"
            testID="vital-temp"
          />
          <MiniVital
            icon="walk"
            label="الخطوات"
            value={steps.toLocaleString("ar-EG")}
            color="#10B981"
            testID="vital-steps"
          />
          <MiniVital
            icon="watch"
            label="الساعة"
            value="متصلة"
            color={C.primary}
            testID="vital-watch"
          />
        </View>

        {/* Connected device card */}
        <View style={styles.deviceCard} testID="device-card">
          <View style={styles.deviceLeft}>
            <View style={styles.deviceIconWrap}>
              <Ionicons name="watch" size={28} color={C.primary} />
            </View>
            <View>
              <Text style={styles.deviceName}>Pulse Watch Pro</Text>
              <Text style={styles.deviceMeta}>
                {isStreaming ? "متصلة • تُرسل البيانات" : "غير متصلة"}
              </Text>
            </View>
          </View>
          <View style={styles.batteryWrap}>
            <Ionicons name="battery-half" size={18} color={C.success} />
            <Text style={styles.batteryText}>87%</Text>
          </View>
        </View>

        {/* Quick SOS strip */}
        <TouchableOpacity
          style={styles.quickSos}
          onPress={() => router.push("/tabs/sos")}
          testID="quick-sos-btn"
        >
          <View style={styles.quickSosLeft}>
            <Ionicons name="alert-circle" size={28} color={C.white} />
            <View>
              <Text style={styles.quickSosTitle}>زر الاستغاثة</Text>
              <Text style={styles.quickSosSubtitle}>تواصل فوري مع جهة الطوارئ</Text>
            </View>
          </View>
          <Ionicons name="chevron-back" size={22} color={C.white} />
        </TouchableOpacity>

        {/* Debug simulate */}
        <TouchableOpacity
          style={styles.debugBtn}
          onPress={() => {
            simulateAnomaly();
            Alert.alert(
              "محاكاة تدهور",
              "ستلاحظ ارتفاع النبض وانخفاض الأكسجين خلال ثوانٍ — التطبيق سيرسل تنبيهاً تلقائياً عند تجاوز الحدود."
            );
          }}
          testID="simulate-anomaly-btn"
        >
          <Ionicons name="flask" size={18} color={C.warning} />
          <Text style={styles.debugText}>محاكاة تدهور حيوي (اختبار)</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MiniVital({ icon, label, value, color, critical, testID }: any) {
  return (
    <View
      testID={testID}
      style={[
        styles.miniCard,
        critical && { borderColor: C.sosRed, backgroundColor: "#1A0E11" },
      ]}
    >
      <View style={styles.miniTop}>
        <Ionicons name={icon} size={20} color={critical ? C.sosRed : color} />
        <Text style={styles.miniLabel}>{label}</Text>
      </View>
      <Text style={[styles.miniValue, critical && { color: C.sosRed }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginBottom: 20,
  },
  greeting: { color: C.textMuted, fontSize: 14, textAlign: "right" },
  name: { color: C.white, fontSize: 20, fontWeight: "800", marginTop: 2, textAlign: "right" },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    justifyContent: "center",
    alignItems: "center",
  },
  hero: {
    backgroundColor: C.surface,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
  },
  heroTop: { flexDirection: "row-reverse", alignItems: "center", gap: 8, marginBottom: 20 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.success },
  liveText: { color: C.success, fontSize: 12, fontWeight: "700" },
  bigNumber: { color: C.white, fontSize: 56, fontWeight: "900", marginTop: 16 },
  bigUnit: { color: C.textMuted, fontSize: 14, marginTop: -6 },
  heroStatus: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: C.surfaceElevated,
    borderRadius: 999,
  },
  heroStatusText: { fontSize: 13, fontWeight: "700" },
  grid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  miniCard: {
    width: "48%",
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  miniTop: { flexDirection: "row-reverse", alignItems: "center", gap: 6, marginBottom: 10 },
  miniLabel: { color: C.textMuted, fontSize: 13, fontWeight: "600" },
  miniValue: { color: C.white, fontSize: 24, fontWeight: "800", textAlign: "right" },
  deviceCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 12,
  },
  deviceLeft: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  deviceIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: C.surfaceElevated,
    justifyContent: "center",
    alignItems: "center",
  },
  deviceName: { color: C.white, fontSize: 15, fontWeight: "700" },
  deviceMeta: { color: C.textMuted, fontSize: 12, marginTop: 2 },
  batteryWrap: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    backgroundColor: C.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  batteryText: { color: C.success, fontSize: 12, fontWeight: "700" },
  quickSos: {
    backgroundColor: C.sosRed,
    borderRadius: 18,
    padding: 18,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: C.sosRed,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    marginTop: 4,
  },
  quickSosLeft: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  quickSosTitle: { color: C.white, fontSize: 17, fontWeight: "800" },
  quickSosSubtitle: { color: "#FED7D7", fontSize: 12, marginTop: 2 },
  debugBtn: {
    marginTop: 16,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: C.warning,
  },
  debugText: { color: C.warning, fontSize: 13, fontWeight: "700" },
});
