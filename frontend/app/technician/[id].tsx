import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { Avatar, Button, Input, Stars, VerifiedBadge } from "../../src/ui";
import { apiErrorMessage, useAuth } from "../../src/auth";
import { categoryIonIcon } from "../../src/utils";

export default function TechDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [t, setT] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [cats, setCats] = useState<any[]>([]);
  const [showOrder, setShowOrder] = useState(false);
  const [desc, setDesc] = useState("");
  const [address, setAddress] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [tech, cat] = await Promise.all([
          api.get(`/technicians/${id}`),
          api.get("/categories"),
        ]);
        setT(tech.data);
        setCats(cat.data);
      } catch {
        Alert.alert("خطأ", "تعذر تحميل بيانات الفني");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function submitOrder() {
    if (!desc || !address) {
      Alert.alert("تنبيه", "الرجاء وصف المشكلة وإدخال العنوان");
      return;
    }
    try {
      setPosting(true);
      await api.post("/orders", {
        technician_id: t.id,
        category_id: t.category_id,
        description: desc,
        address,
      });
      setShowOrder(false);
      setDesc("");
      setAddress("");
      Alert.alert("تم", "تم إرسال الطلب للفني بنجاح");
      router.push("/(customer)/orders");
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setPosting(false);
    }
  }

  if (loading)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <ActivityIndicator color={COLORS.primary} />
      </SafeAreaView>
    );

  if (!t) return null;

  const cat = cats.find((c) => c.id === t.category_id);
  const rb = t.ratings_breakdown || { quality: 0, price: 0, timing: 0 };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: SPACING.xxl }}>
        {/* Hero header */}
        <View style={styles.hero}>
          <TouchableOpacity onPress={() => router.back()} style={styles.back} testID="tech-back">
            <Ionicons name="chevron-forward" size={22} color={COLORS.textInverse} />
          </TouchableOpacity>
          <View style={styles.heroBody}>
            <Avatar name={t.name} uri={t.avatar} size={96} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: SPACING.md }}>
              <Text style={styles.heroName}>{t.name}</Text>
              {t.is_verified && <VerifiedBadge />}
            </View>
            {cat && (
              <View style={styles.heroCat}>
                <Ionicons name={categoryIonIcon(cat.icon)} size={14} color={COLORS.gold} />
                <Text style={styles.heroCatText}>{cat.name_ar}</Text>
              </View>
            )}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: SPACING.sm }}>
              <Stars value={t.rating_avg || 0} />
              <Text style={styles.heroSub}>
                {(t.rating_avg || 0).toFixed(1)} ({t.rating_count || 0} تقييم)
              </Text>
            </View>
          </View>
        </View>

        {/* Key stats */}
        <View style={styles.statRow}>
          <StatPill icon="ribbon" label="الخبرة" value={`${t.experience_years || 0} سنوات`} />
          <StatPill icon="location" label="المدينة" value={t.city || "—"} />
          <StatPill
            icon={t.is_available ? "ellipse" : "ellipse-outline"}
            label="الحالة"
            value={t.is_available ? "متاح" : "غير متاح"}
            color={t.is_available ? COLORS.success : COLORS.textDisabled}
          />
        </View>

        {/* About */}
        {t.bio && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>نبذة عن الفني</Text>
            <Text style={styles.bio}>{t.bio}</Text>
          </View>
        )}

        {/* Ratings breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>تفاصيل التقييمات</Text>
          <RatingBar label="جودة العمل" value={rb.quality} />
          <RatingBar label="السعر" value={rb.price} />
          <RatingBar label="الالتزام بالوقت" value={rb.timing} />
        </View>

        {/* Gallery */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ألبوم الأعمال</Text>
          {(!t.gallery || t.gallery.length === 0) ? (
            <Text style={styles.emptySub}>لا توجد صور في ألبوم الأعمال</Text>
          ) : (
            <View style={styles.gallery}>
              {t.gallery.map((g: string, i: number) => (
                <Image key={i} source={{ uri: g }} style={styles.galleryImg} />
              ))}
            </View>
          )}
        </View>

        {/* Reviews */}
        {t.reviews && t.reviews.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>آخر التقييمات</Text>
            {t.reviews.slice(-5).reverse().map((r: any) => (
              <View key={r.id} style={styles.review}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={styles.reviewName}>{r.customer_name || "زبون"}</Text>
                  <Stars value={r.avg} size={12} />
                </View>
                {r.comment ? <Text style={styles.reviewText}>{r.comment}</Text> : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* CTA */}
      {user?.role === "customer" && (
        <View style={styles.ctaRow}>
          <Button
            testID="chat-tech"
            variant="secondary"
            icon="chatbubble"
            label="محادثة"
            onPress={() => router.push(`/chat/${t.id}`)}
            style={{ flex: 1 }}
          />
          <Button
            testID="book-tech"
            label="طلب خدمة"
            icon="flash"
            onPress={() => setShowOrder(true)}
            style={{ flex: 1.5 }}
          />
        </View>
      )}

      {/* Order modal */}
      <Modal visible={showOrder} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1, justifyContent: "flex-end" }}
        >
          <TouchableOpacity style={styles.modalBg} onPress={() => setShowOrder(false)} activeOpacity={1} />
          <View style={styles.modal}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>طلب خدمة من {t.name}</Text>
            <View style={{ gap: SPACING.md, marginTop: SPACING.md }}>
              <Input testID="order-desc" value={desc} onChangeText={setDesc} placeholder="صف المشكلة..." multiline icon="help-circle" />
              <Input testID="order-addr" value={address} onChangeText={setAddress} placeholder="العنوان" icon="location" />
              <Button testID="order-submit" label="إرسال الطلب" loading={posting} onPress={submitOrder} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function StatPill({ icon, label, value, color }: any) {
  return (
    <View style={styles.statPill}>
      <Ionicons name={icon} size={14} color={color || COLORS.primary} />
      <View>
        <Text style={styles.statPillLabel}>{label}</Text>
        <Text style={styles.statPillValue}>{value}</Text>
      </View>
    </View>
  );
}

function RatingBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(0, Math.min(1, value / 5)) * 100;
  return (
    <View style={styles.rbRow}>
      <Text style={styles.rbLabel}>{label}</Text>
      <View style={styles.rbBar}>
        <View style={[styles.rbFill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.rbValue}>{value.toFixed(1)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: COLORS.primary, paddingTop: SPACING.md, paddingBottom: SPACING.xl },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginStart: SPACING.md,
  },
  heroBody: { alignItems: "center", paddingHorizontal: SPACING.lg },
  heroName: { fontFamily: FONTS.h1, fontSize: 26, color: COLORS.textInverse },
  heroSub: { fontFamily: FONTS.body, color: COLORS.goldLight, fontSize: 13 },
  heroCat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: "rgba(212,175,55,0.15)",
  },
  heroCatText: { fontFamily: FONTS.bodyBold, color: COLORS.gold, fontSize: 12 },
  statRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: -SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  statPillLabel: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 11 },
  statPillValue: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 13 },
  section: { padding: SPACING.lg, paddingTop: SPACING.md },
  sectionTitle: { fontFamily: FONTS.h3, color: COLORS.textPrimary, fontSize: 17, marginBottom: SPACING.sm },
  bio: { fontFamily: FONTS.body, color: COLORS.textPrimary, fontSize: 14, lineHeight: 22 },
  emptySub: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 13 },
  gallery: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  galleryImg: { width: "31%", aspectRatio: 1, borderRadius: 10, backgroundColor: COLORS.surfaceAlt },
  review: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  reviewName: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 13 },
  reviewText: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 13, marginTop: 6 },
  rbRow: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginBottom: SPACING.sm },
  rbLabel: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textPrimary, width: 100 },
  rbBar: { flex: 1, height: 8, backgroundColor: COLORS.surfaceAlt, borderRadius: 4, overflow: "hidden" },
  rbFill: { height: "100%", backgroundColor: COLORS.gold },
  rbValue: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 13, width: 32, textAlign: "left" },
  ctaRow: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: SPACING.md,
    flexDirection: "row",
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalBg: { flex: 1, backgroundColor: "rgba(15,23,42,0.5)" },
  modal: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: SPACING.md,
  },
  modalTitle: { fontFamily: FONTS.h2, color: COLORS.textPrimary, fontSize: 18 },
});
