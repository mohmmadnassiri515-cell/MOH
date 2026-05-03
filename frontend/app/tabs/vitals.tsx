import React, { useMemo } from "react";
import { View, Text, ScrollView, StyleSheet, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useVitals } from "../../src/vitals";
import { C } from "../../src/theme";
import Sparkline from "../../components/Sparkline";

const { width } = Dimensions.get("window");

export default function VitalsTab() {
  const { history, latest } = useVitals();

  const bpmSeries = useMemo(() => history.map((h) => h.bpm), [history]);
  const spo2Series = useMemo(() => history.map((h) => h.spo2), [history]);
  const tempSeries = useMemo(() => history.map((h) => h.temperature), [history]);

  const bpmAvg = avg(bpmSeries);
  const spo2Avg = avg(spo2Series);
  const tempAvg = avg(tempSeries);

  return (
    <SafeAreaView style={styles.safe} testID="vitals-screen">
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>العلامات الحيوية</Text>
          <Text style={styles.subtitle}>آخر {history.length} قراءة مباشرة</Text>
        </View>

        <ChartCard
          testID="chart-bpm"
          icon="heart"
          iconColor={C.sosRed}
          title="معدل النبض"
          unit="BPM"
          current={latest?.bpm ?? 0}
          average={bpmAvg}
          data={bpmSeries}
          color={C.sosRed}
        />

        <ChartCard
          testID="chart-spo2"
          icon="water"
          iconColor="#4FACFE"
          title="الأكسجين"
          unit="%"
          current={latest?.spo2 ?? 0}
          average={spo2Avg}
          data={spo2Series}
          color="#4FACFE"
        />

        <ChartCard
          testID="chart-temp"
          icon="thermometer"
          iconColor={C.warning}
          title="درجة الحرارة"
          unit="°C"
          current={latest?.temperature ?? 0}
          average={tempAvg}
          data={tempSeries}
          color={C.warning}
          decimal
        />

        <View style={styles.infoCard}>
          <Ionicons name="shield-checkmark" size={22} color={C.primary} />
          <View style={{ flex: 1, marginStart: 12 }}>
            <Text style={styles.infoTitle}>حماية بياناتك</Text>
            <Text style={styles.infoText}>
              البيانات الطبية الحساسة مشفرة AES-256 في قاعدة البيانات، والجلسة محفوظة في المخزن الآمن للجهاز.
            </Text>
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function ChartCard({ icon, iconColor, title, unit, current, average, data, color, decimal, testID }: any) {
  const display = decimal ? (current || 0).toFixed(1) : Math.round(current || 0);
  const avgDisplay = decimal ? average.toFixed(1) : Math.round(average);
  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Ionicons name={icon} size={22} color={iconColor} />
          <Text style={styles.cardTitle}>{title}</Text>
        </View>
        <View>
          <Text style={styles.currentValue}>
            {display} <Text style={styles.currentUnit}>{unit}</Text>
          </Text>
        </View>
      </View>
      <Sparkline data={data} width={width - 80} height={90} color={color} />
      <View style={styles.statsRow}>
        <Stat label="المتوسط" value={`${avgDisplay} ${unit}`} />
        <Stat label="القراءات" value={`${data.length}`} />
        <Stat
          label="الذروة"
          value={data.length ? `${decimal ? Math.max(...data).toFixed(1) : Math.max(...data)} ${unit}` : "--"}
        />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function avg(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 20 },
  headerRow: { marginBottom: 16 },
  title: { color: C.white, fontSize: 24, fontWeight: "800", textAlign: "right" },
  subtitle: { color: C.textMuted, fontSize: 13, marginTop: 4, textAlign: "right" },
  card: {
    backgroundColor: C.surface,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardHeader: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  cardHeaderLeft: { flexDirection: "row-reverse", alignItems: "center", gap: 8 },
  cardTitle: { color: C.white, fontSize: 16, fontWeight: "700" },
  currentValue: { color: C.white, fontSize: 24, fontWeight: "800" },
  currentUnit: { color: C.textMuted, fontSize: 13, fontWeight: "600" },
  statsRow: {
    flexDirection: "row-reverse",
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  statLabel: { color: C.textMuted, fontSize: 11, marginBottom: 4 },
  statValue: { color: C.white, fontSize: 14, fontWeight: "700" },
  infoCard: {
    flexDirection: "row-reverse",
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    marginTop: 6,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "flex-start",
  },
  infoTitle: { color: C.white, fontWeight: "700", fontSize: 14, textAlign: "right", marginBottom: 4 },
  infoText: { color: C.textMuted, fontSize: 13, lineHeight: 20, textAlign: "right" },
});
