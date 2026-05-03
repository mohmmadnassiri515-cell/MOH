import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { useAuth, apiErrorMessage } from "../../src/auth";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Button } from "../../src/ui";
import { formatIQD, formatDate } from "../../src/utils";

type Tx = { id: string; amount: number; method: string; note: string; status: string; created_at: string };

export default function Wallet() {
  const { user, refresh } = useAuth();
  const [balance, setBalance] = useState(user?.wallet_balance || 0);
  const [expires, setExpires] = useState<string | undefined>(user?.subscription_expires);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/wallet");
      setBalance(data.balance);
      setExpires(data.subscription_expires);
      setTxs(data.transactions);
      await refresh();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refresh]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function topup(amount: number, method: string) {
    try {
      setBusy(true);
      await api.post("/wallet/topup", { amount, method });
      Alert.alert("تم الشحن", `تم شحن ${formatIQD(amount)} إلى محفظتك بنجاح (محاكاة)`);
      load();
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function renew() {
    try {
      setBusy(true);
      await api.post("/wallet/renew");
      Alert.alert("تم التجديد", "تم تجديد اشتراكك لمدة 30 يوماً");
      load();
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>المحفظة</Text>
        </View>

        {/* Balance card */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>الرصيد الحالي</Text>
          <Text style={styles.balanceValue}>{formatIQD(balance)}</Text>
          <View style={styles.subBar}>
            <Ionicons name="calendar" size={14} color={COLORS.goldLight} />
            <Text style={styles.subText}>
              الاشتراك حتى: {expires ? formatDate(expires) : "—"}
            </Text>
          </View>
        </View>

        {/* Renew subscription */}
        <View style={{ padding: SPACING.lg, paddingBottom: 0 }}>
          <Button
            testID="renew-sub-btn"
            label={`تجديد الاشتراك (${formatIQD(25000)} / شهر)`}
            icon="refresh-circle"
            variant="gold"
            onPress={renew}
            loading={busy}
          />
        </View>

        {/* Topup options */}
        <View style={{ padding: SPACING.lg }}>
          <Text style={styles.sectionTitle}>شحن المحفظة</Text>
          <Text style={styles.sectionSub}>اختر طريقة الدفع (محاكاة)</Text>

          <View style={styles.payRow}>
            <TouchableOpacity testID="pay-zaincash" style={[styles.payCard, { borderColor: "#9333EA" }]} onPress={() => topup(25000, "zaincash")} disabled={busy}>
              <View style={[styles.payIcon, { backgroundColor: "#9333EA22" }]}>
                <Ionicons name="phone-portrait" size={20} color="#9333EA" />
              </View>
              <Text style={styles.payLabel}>زين كاش</Text>
              <Text style={styles.paySub}>25,000 د.ع</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="pay-master" style={[styles.payCard, { borderColor: COLORS.info }]} onPress={() => topup(50000, "mastercard")} disabled={busy}>
              <View style={[styles.payIcon, { backgroundColor: COLORS.info + "22" }]}>
                <Ionicons name="card" size={20} color={COLORS.info} />
              </View>
              <Text style={styles.payLabel}>ماستر كارد</Text>
              <Text style={styles.paySub}>50,000 د.ع</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="pay-cash" style={[styles.payCard, { borderColor: COLORS.success }]} onPress={() => topup(10000, "cash")} disabled={busy}>
              <View style={[styles.payIcon, { backgroundColor: COLORS.success + "22" }]}>
                <Ionicons name="cash" size={20} color={COLORS.success} />
              </View>
              <Text style={styles.payLabel}>نقداً</Text>
              <Text style={styles.paySub}>10,000 د.ع</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Transactions */}
        <View style={{ padding: SPACING.lg, paddingTop: 0 }}>
          <Text style={styles.sectionTitle}>سجل العمليات</Text>
          {loading ? (
            <ActivityIndicator color={COLORS.primary} style={{ marginTop: 20 }} />
          ) : txs.length === 0 ? (
            <Text style={styles.empty}>لا يوجد عمليات بعد</Text>
          ) : (
            txs.map((t) => (
              <View key={t.id} style={styles.txRow}>
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: (t.amount >= 0 ? COLORS.success : COLORS.error) + "22" },
                  ]}
                >
                  <Ionicons
                    name={t.amount >= 0 ? "arrow-down" : "arrow-up"}
                    size={16}
                    color={t.amount >= 0 ? COLORS.success : COLORS.error}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txNote}>{t.note}</Text>
                  <Text style={styles.txDate}>{formatDate(t.created_at)}</Text>
                </View>
                <Text style={[styles.txAmount, { color: t.amount >= 0 ? COLORS.success : COLORS.error }]}>
                  {t.amount >= 0 ? "+" : ""}
                  {formatIQD(Math.abs(t.amount))}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: SPACING.lg, paddingBottom: 0 },
  title: { fontFamily: FONTS.h1, fontSize: 26, color: COLORS.textPrimary },
  balanceCard: {
    margin: SPACING.lg,
    padding: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    ...SHADOWS.md,
  },
  balanceLabel: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.goldLight },
  balanceValue: { fontFamily: FONTS.h1, fontSize: 34, color: COLORS.textInverse, marginTop: 4 },
  subBar: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: SPACING.md },
  subText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.goldLight },
  sectionTitle: { fontFamily: FONTS.h3, fontSize: 17, color: COLORS.textPrimary },
  sectionSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textSecondary, marginTop: 4, marginBottom: SPACING.md },
  payRow: { flexDirection: "row", gap: SPACING.sm },
  payCard: {
    flex: 1,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: "center",
    gap: 6,
    ...SHADOWS.sm,
  },
  payIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  payLabel: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.textPrimary },
  paySub: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary },
  empty: { fontFamily: FONTS.body, color: COLORS.textSecondary, textAlign: "center", marginTop: 20 },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.sm,
  },
  txIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  txNote: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textPrimary },
  txDate: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  txAmount: { fontFamily: FONTS.bodyBold, fontSize: 14 },
});
