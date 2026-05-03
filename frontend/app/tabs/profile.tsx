import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { api } from "../../src/api";
import { useAuth } from "../../src/auth";
import { C } from "../../src/theme";

export default function ProfileTab() {
  const router = useRouter();
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<any[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, a] = await Promise.all([api.get("/medical-profile"), api.get("/alerts")]);
      setProfile(p.data);
      setAlerts(a.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      </SafeAreaView>
    );
  }

  const allergies: string[] = profile?.allergies || [];
  const meds: string[] = profile?.medications || [];
  const conditions: string[] = profile?.chronic_conditions || [];

  return (
    <SafeAreaView style={styles.safe} testID="profile-screen">
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl tintColor={C.primary} refreshing={loading} onRefresh={load} />}
      >
        {/* Identity */}
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0) || "?"}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>

          <View style={styles.quickRow}>
            {profile?.blood_type && (
              <View style={styles.bloodBadge} testID="blood-badge">
                <Ionicons name="water" size={16} color={C.white} />
                <Text style={styles.bloodBadgeText}>{profile.blood_type}</Text>
              </View>
            )}
            {profile?.gender && (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{profile.gender === "male" ? "ذكر" : "أنثى"}</Text>
              </View>
            )}
            {profile?.date_of_birth && (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{profile.date_of_birth}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Emergency contact */}
        <Section title="📞 جهة الطوارئ" highlight>
          {profile?.emergency_contact_phone ? (
            <>
              <Row icon="person" label="الاسم" value={profile.emergency_contact_name || "—"} />
              <Row icon="call" label="الهاتف" value={profile.emergency_contact_phone} />
            </>
          ) : (
            <Text style={styles.empty}>لم يتم تعيين جهة اتصال للطوارئ</Text>
          )}
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => router.push("/auth/medical-setup")}
            testID="edit-profile-btn"
          >
            <Ionicons name="create" size={16} color={C.primary} />
            <Text style={styles.editBtnText}>تعديل</Text>
          </TouchableOpacity>
        </Section>

        <Section title="القياسات">
          <Row icon="resize" label="الطول" value={profile?.height_cm ? `${profile.height_cm} سم` : "—"} />
          <Row icon="barbell" label="الوزن" value={profile?.weight_kg ? `${profile.weight_kg} كج` : "—"} />
        </Section>

        <Section title="🧬 المعلومات الطبية">
          <Text style={styles.subLabel}>الحساسية</Text>
          <ChipRow items={allergies} empty="لا توجد" color={C.warning} />
          <Text style={styles.subLabel}>الأدوية</Text>
          <ChipRow items={meds} empty="لا توجد" color={C.primary} />
          <Text style={styles.subLabel}>أمراض مزمنة</Text>
          <ChipRow items={conditions} empty="لا توجد" color={C.sosRed} />
        </Section>

        {/* Alerts history */}
        <Section title="🚨 سجل التنبيهات">
          {alerts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="shield-checkmark" size={36} color={C.textMuted} />
              <Text style={styles.emptyTitle}>لا توجد تنبيهات</Text>
              <Text style={styles.emptyText}>كل شيء آمن. استمر في الاعتناء بنفسك.</Text>
            </View>
          ) : (
            alerts.slice(0, 10).map((a) => <AlertItem key={a.id} alert={a} />)
          )}
        </Section>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children, highlight }: any) {
  return (
    <View
      style={[
        styles.section,
        highlight && { borderColor: C.sosRed, backgroundColor: "#1A0E11" },
      ]}
    >
      <Text style={[styles.sectionTitle, highlight && { color: C.sosRed }]}>{title}</Text>
      {children}
    </View>
  );
}

function Row({ icon, label, value }: any) {
  return (
    <View style={styles.row}>
      <Ionicons name={icon} size={18} color={C.textMuted} />
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function ChipRow({ items, empty, color }: { items: string[]; empty: string; color: string }) {
  if (!items.length) return <Text style={styles.empty}>{empty}</Text>;
  return (
    <View style={styles.chipRow}>
      {items.map((it, i) => (
        <View key={i} style={[styles.infoChip, { borderColor: color }]}>
          <Text style={[styles.infoChipText, { color }]}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

function AlertItem({ alert }: any) {
  const isSos = alert.alert_type === "sos_manual";
  const iconName = isSos ? "warning" : "pulse";
  const color = isSos ? C.sosRed : C.warning;
  const date = new Date(alert.created_at);
  return (
    <View style={styles.alertItem} testID="alert-history-card">
      <View style={[styles.alertDot, { backgroundColor: color }]}>
        <Ionicons name={iconName} size={14} color={C.white} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.alertTitle}>{alert.message || "تنبيه"}</Text>
        <Text style={styles.alertMeta}>
          {date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}
        </Text>
        {(alert.bpm || alert.spo2) && (
          <Text style={styles.alertVitals}>
            {alert.bpm && `نبض ${alert.bpm} • `}
            {alert.spo2 && `أكسجين ${alert.spo2}%`}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 20 },
  identity: { alignItems: "center", marginBottom: 18 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: C.surface,
    borderWidth: 3,
    borderColor: C.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: C.primary,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
  avatarText: { color: C.primary, fontSize: 42, fontWeight: "800" },
  name: { color: C.white, fontSize: 22, fontWeight: "800", marginTop: 10 },
  email: { color: C.textMuted, fontSize: 13, marginTop: 4 },
  quickRow: { flexDirection: "row-reverse", gap: 8, marginTop: 12, flexWrap: "wrap", justifyContent: "center" },
  bloodBadge: {
    backgroundColor: C.sosRed,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
  },
  bloodBadgeText: { color: C.white, fontWeight: "800", fontSize: 13 },
  chip: {
    backgroundColor: C.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipText: { color: C.white, fontSize: 12, fontWeight: "600" },
  section: {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionTitle: { color: C.white, fontSize: 16, fontWeight: "700", marginBottom: 12, textAlign: "right" },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 10,
  },
  rowLabel: { color: C.textMuted, fontSize: 14, flex: 1, textAlign: "right" },
  rowValue: { color: C.white, fontSize: 14, fontWeight: "700" },
  subLabel: { color: C.textMuted, fontSize: 12, marginTop: 10, marginBottom: 6, textAlign: "right", fontWeight: "700" },
  chipRow: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 6 },
  infoChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  infoChipText: { fontSize: 12, fontWeight: "700" },
  empty: { color: C.textDim, fontSize: 13, textAlign: "right", paddingVertical: 4 },
  emptyState: { alignItems: "center", paddingVertical: 20 },
  emptyTitle: { color: C.white, fontSize: 15, fontWeight: "700", marginTop: 10 },
  emptyText: { color: C.textMuted, fontSize: 12, marginTop: 4 },
  editBtn: {
    marginTop: 12,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: C.surfaceElevated,
  },
  editBtnText: { color: C.primary, fontWeight: "700", fontSize: 14 },
  alertItem: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  alertDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  alertTitle: { color: C.white, fontSize: 14, fontWeight: "700", textAlign: "right" },
  alertMeta: { color: C.textMuted, fontSize: 11, marginTop: 2, textAlign: "right" },
  alertVitals: { color: C.textMuted, fontSize: 11, marginTop: 2, textAlign: "right" },
});
