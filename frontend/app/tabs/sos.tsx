import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  withRepeat,
  withTiming,
  useAnimatedStyle,
  Easing,
} from "react-native-reanimated";
import { api, extractError } from "../../src/api";
import { useVitals } from "../../src/vitals";
import { C } from "../../src/theme";

export default function SosTab() {
  const { latest } = useVitals();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [lastAlert, setLastAlert] = useState<any>(null);

  const ring = useSharedValue(1);
  useEffect(() => {
    ring.value = withRepeat(withTiming(1.2, { duration: 1000, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [ring]);
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: ring.value }], opacity: 2 - ring.value }));

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === "granted") {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      fireAlert();
      return;
    }
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {}
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const fireAlert = async () => {
    setCountdown(null);
    setSending(true);
    try {
      const { data } = await api.post("/alerts", {
        alert_type: "sos_manual",
        message: "نداء استغاثة من المستخدم",
        bpm: latest?.bpm,
        spo2: latest?.spo2,
        temperature: latest?.temperature,
        latitude: location?.lat ?? null,
        longitude: location?.lng ?? null,
      });
      setLastAlert(data);
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
    } catch (e) {
      Alert.alert("خطأ", extractError(e));
    } finally {
      setSending(false);
    }
  };

  const onPressSos = () => {
    if (countdown !== null) return; // already counting
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {}
    setCountdown(3);
  };

  const cancel = () => setCountdown(null);

  return (
    <SafeAreaView style={styles.safe} testID="sos-screen">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>زر الاستغاثة</Text>
        <Text style={styles.subtitle}>اضغط لإرسال بلاغ فوري لجهة الطوارئ مع موقعك وبياناتك الحيوية</Text>

        <View style={styles.sosWrap}>
          <Animated.View style={[styles.sosRing, ringStyle]} />
          <TouchableOpacity
            testID="sos-emergency-button"
            activeOpacity={0.85}
            onPress={onPressSos}
            disabled={sending || countdown !== null}
            style={styles.sosBtn}
          >
            {countdown !== null ? (
              <>
                <Text style={styles.countdown}>{countdown}</Text>
                <Text style={styles.sosSubText}>اضغط لإلغاء</Text>
              </>
            ) : sending ? (
              <ActivityIndicator color={C.white} size="large" />
            ) : (
              <>
                <Ionicons name="warning" size={44} color={C.white} />
                <Text style={styles.sosText}>SOS</Text>
                <Text style={styles.sosSubText}>استغاثة</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {countdown !== null && (
          <TouchableOpacity style={styles.cancelBtn} onPress={cancel} testID="sos-cancel-btn">
            <Text style={styles.cancelText}>إلغاء البلاغ</Text>
          </TouchableOpacity>
        )}

        {/* Location status */}
        <View style={styles.statusCard}>
          <Ionicons name="location" size={20} color={location ? C.primary : C.textMuted} />
          <View style={{ flex: 1, marginStart: 10 }}>
            <Text style={styles.statusTitle}>
              {location ? "تم تحديد موقعك" : "جارٍ تحديد الموقع..."}
            </Text>
            {location && (
              <Text style={styles.statusMeta}>
                {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.statusCard}>
          <Ionicons name="pulse" size={20} color={C.sosRed} />
          <View style={{ flex: 1, marginStart: 10 }}>
            <Text style={styles.statusTitle}>حالتك الحيوية الآن</Text>
            <Text style={styles.statusMeta}>
              نبض {latest?.bpm ?? "--"} • أكسجين {latest?.spo2 ?? "--"}% • حرارة{" "}
              {latest?.temperature?.toFixed(1) ?? "--"}°
            </Text>
          </View>
        </View>

        {lastAlert && (
          <View style={styles.lastAlert} testID="last-alert-card">
            <Ionicons name="checkmark-circle" size={24} color={C.success} />
            <View style={{ flex: 1, marginStart: 10 }}>
              <Text style={styles.lastAlertTitle}>تم إرسال البلاغ</Text>
              <Text style={styles.lastAlertMeta}>
                {lastAlert.emergency_contact_notified
                  ? `تم إخطار ${lastAlert.emergency_contact_name || "جهة الاتصال"} على ${lastAlert.emergency_contact_phone}`
                  : "الرجاء ضبط رقم الطوارئ في الملف الطبي"}
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 20, alignItems: "center" },
  title: { color: C.white, fontSize: 26, fontWeight: "800", marginTop: 4 },
  subtitle: {
    color: C.textMuted,
    fontSize: 14,
    marginTop: 8,
    marginBottom: 24,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 10,
  },
  sosWrap: {
    width: 280,
    height: 280,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 8,
  },
  sosRing: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 4,
    borderColor: C.sosRed,
  },
  sosBtn: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: C.sosRed,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: C.sosRed,
    shadowOpacity: 0.7,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  sosText: { color: C.white, fontSize: 36, fontWeight: "900", marginTop: 6, letterSpacing: 2 },
  sosSubText: { color: "#FED7D7", fontSize: 14, marginTop: 2 },
  countdown: { color: C.white, fontSize: 96, fontWeight: "900", lineHeight: 100 },
  cancelBtn: {
    marginTop: 12,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  cancelText: { color: C.white, fontSize: 16, fontWeight: "700" },
  statusCard: {
    width: "100%",
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row-reverse",
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  statusTitle: { color: C.white, fontSize: 14, fontWeight: "700", textAlign: "right" },
  statusMeta: { color: C.textMuted, fontSize: 12, marginTop: 2, textAlign: "right" },
  lastAlert: {
    width: "100%",
    backgroundColor: "#0E1F17",
    borderRadius: 14,
    padding: 14,
    flexDirection: "row-reverse",
    alignItems: "center",
    marginTop: 16,
    borderWidth: 1,
    borderColor: C.success,
  },
  lastAlertTitle: { color: C.success, fontSize: 14, fontWeight: "800", textAlign: "right" },
  lastAlertMeta: { color: C.textMuted, fontSize: 12, marginTop: 2, textAlign: "right" },
});
