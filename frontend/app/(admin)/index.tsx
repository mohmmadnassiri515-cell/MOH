import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter, Redirect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, apiErrorMessage } from "../../src/auth";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Avatar, Button, Input, VerifiedBadge, Stars } from "../../src/ui";
import { categoryIonIcon, formatIQD } from "../../src/utils";

type Stats = {
  total_customers: number;
  total_technicians: number;
  pending_technicians: number;
  total_orders: number;
  total_categories: number;
};
type Tech = any;
type Cat = { id: string; name_ar: string; name_en: string; icon: string; estimated_price: number };

export default function AdminHome() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<"overview" | "techs" | "cats">("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [techs, setTechs] = useState<Tech[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [editCat, setEditCat] = useState<Cat | null>(null);
  const [newCat, setNewCat] = useState({ name_ar: "", name_en: "", estimated_price: "" });

  const load = useCallback(async () => {
    try {
      const [s, t, c] = await Promise.all([
        api.get<Stats>("/admin/stats"),
        api.get<Tech[]>("/admin/technicians"),
        api.get<Cat[]>("/categories"),
      ]);
      setStats(s.data);
      setTechs(t.data);
      setCats(c.data);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (user === undefined) return null;
  if (!user || user.role !== "admin") return <Redirect href="/role-select" />;

  async function approve(id: string) {
    try {
      await api.post(`/admin/technicians/${id}/approve`);
      load();
    } catch (e: any) { Alert.alert("خطأ", apiErrorMessage(e)); }
  }
  async function ban(id: string) {
    try {
      await api.post(`/admin/technicians/${id}/ban`);
      load();
    } catch (e: any) { Alert.alert("خطأ", apiErrorMessage(e)); }
  }
  async function toggleVerify(t: Tech) {
    try {
      const url = t.is_verified ? `/admin/technicians/${t.id}/unverify` : `/admin/technicians/${t.id}/verify`;
      await api.post(url);
      load();
    } catch (e: any) { Alert.alert("خطأ", apiErrorMessage(e)); }
  }

  async function saveCat() {
    try {
      if (editCat) {
        await api.put(`/categories/${editCat.id}`, editCat);
      } else if (newCat.name_ar && newCat.name_en) {
        await api.post("/categories", {
          name_ar: newCat.name_ar,
          name_en: newCat.name_en,
          icon: "briefcase",
          estimated_price: Number(newCat.estimated_price) || 0,
        });
        setNewCat({ name_ar: "", name_en: "", estimated_price: "" });
      }
      setEditCat(null);
      load();
    } catch (e: any) { Alert.alert("خطأ", apiErrorMessage(e)); }
  }
  async function delCat(id: string) {
    Alert.alert("حذف", "هل تريد حذف هذا القسم؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          try { await api.delete(`/categories/${id}`); load(); } catch (e: any) { Alert.alert("خطأ", apiErrorMessage(e)); }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.primaryDark }} edges={["top"]}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.gold} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>لوحة الإدارة</Text>
            <Text style={styles.name}>{user.name}</Text>
          </View>
          <TouchableOpacity
            testID="admin-logout"
            onPress={async () => {
              await logout();
              router.replace("/role-select");
            }}
            style={styles.logout}
          >
            <Ionicons name="log-out" size={18} color={COLORS.gold} />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          {[
            { k: "overview", l: "نظرة عامة", icon: "analytics" },
            { k: "techs", l: "الفنيون", icon: "people" },
            { k: "cats", l: "الأقسام والأسعار", icon: "pricetags" },
          ].map((t) => (
            <TouchableOpacity
              key={t.k}
              testID={`admin-tab-${t.k}`}
              onPress={() => setTab(t.k as any)}
              style={[styles.tab, tab === t.k && { backgroundColor: COLORS.gold }]}
            >
              <Ionicons name={t.icon as any} size={16} color={tab === t.k ? COLORS.primaryDark : COLORS.gold} />
              <Text style={[styles.tabText, { color: tab === t.k ? COLORS.primaryDark : COLORS.gold }]}>{t.l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Overview */}
        {tab === "overview" && stats && (
          <View style={{ padding: SPACING.lg, gap: SPACING.md }}>
            <View style={styles.statsGrid}>
              <StatBox icon="person" label="الزبائن" value={stats.total_customers} color={COLORS.info} />
              <StatBox icon="construct" label="الفنيون" value={stats.total_technicians} color={COLORS.gold} />
              <StatBox icon="time" label="بانتظار الموافقة" value={stats.pending_technicians} color={COLORS.warning} />
              <StatBox icon="document-text" label="إجمالي الطلبات" value={stats.total_orders} color={COLORS.secondary} />
            </View>

            {/* Active technicians map (visualized) */}
            <View style={styles.mapCard}>
              <Text style={styles.cardTitle}>الفنيون النشطون على الخريطة</Text>
              <View style={styles.mapArea}>
                {techs.filter((t) => t.is_available && t.is_approved).slice(0, 8).map((t, i) => (
                  <View
                    key={t.id}
                    style={[
                      styles.mapPin,
                      {
                        top: 20 + ((i * 31) % 100),
                        left: 20 + ((i * 51) % 220),
                      },
                    ]}
                  >
                    <View style={[styles.pinDot, t.is_verified && { borderColor: COLORS.gold, borderWidth: 2 }]}>
                      <Ionicons name="location" size={14} color={COLORS.textInverse} />
                    </View>
                  </View>
                ))}
                <Text style={styles.mapText}>
                  {techs.filter((t) => t.is_available && t.is_approved).length} فني نشط الآن
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Technicians */}
        {tab === "techs" && (
          <View style={{ padding: SPACING.lg, gap: SPACING.sm }}>
            <Text style={styles.sectionTitle}>إدارة الفنيين ({techs.length})</Text>
            {techs.map((t) => (
              <View key={t.id} style={styles.techRow} testID={`admin-tech-${t.id}`}>
                <Avatar name={t.name} uri={t.avatar} size={48} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={styles.techName}>{t.name}</Text>
                    {t.is_verified && <VerifiedBadge size={12} />}
                  </View>
                  <Text style={styles.techPhone}>{t.phone}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
                    <Stars value={t.rating_avg || 0} size={12} />
                    <Text style={styles.techSub}>({t.rating_count || 0})</Text>
                    <Text style={styles.techSub}>{t.experience_years || 0} سنوات</Text>
                  </View>
                  <View style={styles.techActions}>
                    {t.is_approved ? (
                      <Button testID={`ban-${t.id}`} small variant="danger" label="حظر" onPress={() => ban(t.id)} />
                    ) : (
                      <Button testID={`approve-${t.id}`} small variant="primary" label="قبول" icon="checkmark" onPress={() => approve(t.id)} />
                    )}
                    <Button
                      testID={`verify-${t.id}`}
                      small
                      variant={t.is_verified ? "secondary" : "gold"}
                      label={t.is_verified ? "إلغاء التوثيق" : "توثيق"}
                      icon="shield-checkmark"
                      onPress={() => toggleVerify(t)}
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Categories */}
        {tab === "cats" && (
          <View style={{ padding: SPACING.lg, gap: SPACING.md }}>
            <Text style={styles.sectionTitle}>الأقسام والأسعار التقديرية</Text>

            {cats.map((c) => (
              <View key={c.id} style={styles.catRow}>
                <View style={styles.catIcon}>
                  <Ionicons name={categoryIonIcon(c.icon)} size={20} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  {editCat?.id === c.id ? (
                    <View style={{ gap: 6 }}>
                      <Input
                        testID={`edit-name-${c.id}`}
                        value={editCat.name_ar}
                        onChangeText={(v: string) => setEditCat({ ...editCat, name_ar: v })}
                        placeholder="الاسم"
                      />
                      <Input
                        testID={`edit-price-${c.id}`}
                        value={String(editCat.estimated_price)}
                        onChangeText={(v: string) => setEditCat({ ...editCat, estimated_price: Number(v) || 0 })}
                        placeholder="السعر"
                        keyboardType="number-pad"
                      />
                    </View>
                  ) : (
                    <>
                      <Text style={styles.catName}>{c.name_ar}</Text>
                      <Text style={styles.catPrice}>{formatIQD(c.estimated_price)}</Text>
                    </>
                  )}
                </View>
                {editCat?.id === c.id ? (
                  <Button testID={`save-cat-${c.id}`} small label="حفظ" onPress={saveCat} />
                ) : (
                  <>
                    <TouchableOpacity testID={`edit-cat-${c.id}`} onPress={() => setEditCat(c)} style={styles.iconBtn}>
                      <Ionicons name="create" size={16} color={COLORS.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity testID={`del-cat-${c.id}`} onPress={() => delCat(c.id)} style={styles.iconBtn}>
                      <Ionicons name="trash" size={16} color={COLORS.error} />
                    </TouchableOpacity>
                  </>
                )}
              </View>
            ))}

            <View style={styles.newCatBox}>
              <Text style={styles.newCatTitle}>إضافة قسم جديد</Text>
              <Input
                testID="new-cat-ar"
                value={newCat.name_ar}
                onChangeText={(v: string) => setNewCat({ ...newCat, name_ar: v })}
                placeholder="الاسم بالعربية"
                icon="text"
              />
              <Input
                testID="new-cat-en"
                value={newCat.name_en}
                onChangeText={(v: string) => setNewCat({ ...newCat, name_en: v })}
                placeholder="الاسم بالإنجليزية"
                icon="text"
              />
              <Input
                testID="new-cat-price"
                value={newCat.estimated_price}
                onChangeText={(v: string) => setNewCat({ ...newCat, estimated_price: v })}
                placeholder="السعر التقديري (د.ع)"
                keyboardType="number-pad"
                icon="cash"
              />
              <Button testID="add-cat-btn" label="إضافة قسم" icon="add" onPress={saveCat} />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StatBox({ icon, label, value, color }: any) {
  return (
    <View style={styles.statBox}>
      <View style={[styles.statIcon, { backgroundColor: color + "22" }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.lg,
    backgroundColor: COLORS.primaryDark,
  },
  hello: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.gold },
  name: { fontFamily: FONTS.h2, fontSize: 20, color: COLORS.textInverse, marginTop: 2 },
  logout: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(212,175,55,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  tabText: { fontFamily: FONTS.bodyBold, fontSize: 12 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  statBox: {
    width: "48%",
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.2)",
    ...SHADOWS.md,
  },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  statLabel: { fontFamily: FONTS.body, color: COLORS.goldLight, fontSize: 12 },
  statValue: { fontFamily: FONTS.h1, color: COLORS.textInverse, fontSize: 22, marginTop: 2 },
  mapCard: { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: "rgba(212,175,55,0.2)" },
  cardTitle: { fontFamily: FONTS.bodyBold, color: COLORS.textInverse, fontSize: 15, marginBottom: SPACING.sm },
  mapArea: { height: 160, backgroundColor: "#041024", borderRadius: RADIUS.md, position: "relative", overflow: "hidden" },
  mapPin: { position: "absolute" },
  pinDot: {
    width: 26,
    height: 26,
    borderRadius: 14,
    backgroundColor: COLORS.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  mapText: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    fontFamily: FONTS.bodyMedium,
    color: COLORS.goldLight,
    fontSize: 12,
  },
  sectionTitle: { fontFamily: FONTS.h3, fontSize: 17, color: COLORS.textInverse, marginBottom: SPACING.sm },
  techRow: {
    flexDirection: "row",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.2)",
  },
  techName: { fontFamily: FONTS.bodyBold, color: COLORS.textInverse, fontSize: 15 },
  techPhone: { fontFamily: FONTS.body, color: COLORS.goldLight, fontSize: 12, marginTop: 2 },
  techSub: { fontFamily: FONTS.body, color: COLORS.goldLight, fontSize: 11 },
  techActions: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.sm },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: "rgba(212,175,55,0.2)",
  },
  catIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.gold, alignItems: "center", justifyContent: "center" },
  catName: { fontFamily: FONTS.bodyBold, color: COLORS.textInverse, fontSize: 14 },
  catPrice: { fontFamily: FONTS.body, color: COLORS.goldLight, fontSize: 12, marginTop: 2 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  newCatBox: {
    padding: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  newCatTitle: { fontFamily: FONTS.bodyBold, color: COLORS.gold, fontSize: 15 },
});
