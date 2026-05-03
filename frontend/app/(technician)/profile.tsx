import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth, apiErrorMessage } from "../../src/auth";
import { api } from "../../src/api";
import { Avatar, Button, Input, Stars, VerifiedBadge } from "../../src/ui";
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from "../../src/theme";
import { categoryIonIcon } from "../../src/utils";

export default function TechProfile() {
  const router = useRouter();
  const { user, logout, updateLocal, refresh } = useAuth();
  const [bio, setBio] = useState(user?.bio || "");
  const [city, setCity] = useState(user?.city || "");
  const [exp, setExp] = useState(String(user?.experience_years || 0));
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [catId, setCatId] = useState<string | null>(user?.category_id || null);
  const [gallery, setGallery] = useState<string[]>(user?.gallery || []);

  useEffect(() => {
    api.get("/categories").then(({ data }) => setCategories(data)).catch(() => {});
  }, []);

  async function save() {
    try {
      setSaving(true);
      const { data } = await api.put("/auth/me", {
        bio,
        city,
        experience_years: Number(exp) || 0,
        category_id: catId,
        gallery,
      });
      updateLocal(data);
      Alert.alert("تم", "تم تحديث الملف الشخصي");
    } catch (e: any) {
      Alert.alert("خطأ", apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function pickGalleryImage() {
    try {
      if (Platform.OS !== "web") {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert("إذن مرفوض", "يجب السماح بالوصول إلى الصور");
          return;
        }
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        base64: true,
        quality: 0.6,
        allowsEditing: false,
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
      });
      if (!res.canceled && res.assets?.[0]?.base64) {
        const b64 = `data:image/jpeg;base64,${res.assets[0].base64}`;
        setGallery((g) => [...g, b64]);
      }
    } catch {
      // Silent
    }
  }

  async function pickAvatar() {
    try {
      if (Platform.OS !== "web") {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        base64: true,
        quality: 0.5,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (!res.canceled && res.assets?.[0]?.base64) {
        const b64 = `data:image/jpeg;base64,${res.assets[0].base64}`;
        const { data } = await api.put("/auth/me", { avatar: b64 });
        updateLocal(data);
      }
    } catch {}
  }

  function onLogout() {
    Alert.alert("تأكيد", "هل تريد تسجيل الخروج؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "خروج",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/role-select");
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: SPACING.xxl }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={pickAvatar} testID="pick-avatar">
            <Avatar uri={user?.avatar} name={user?.name} size={88} />
            <View style={styles.avatarEdit}>
              <Ionicons name="camera" size={14} color={COLORS.textInverse} />
            </View>
          </TouchableOpacity>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: SPACING.md }}>
            <Text style={styles.name}>{user?.name}</Text>
            {user?.is_verified && <VerifiedBadge />}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
            <Stars value={user?.rating_avg || 0} />
            <Text style={styles.sub}>({user?.rating_count || 0} تقييم)</Text>
          </View>
          {!user?.is_approved && (
            <View style={styles.pendingBanner}>
              <Ionicons name="time" size={14} color={COLORS.warning} />
              <Text style={styles.pendingText}>حسابك قيد مراجعة الإدارة</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionLabel}>المعلومات</Text>
        <View style={{ gap: SPACING.md }}>
          <Input testID="bio" value={bio} onChangeText={setBio} placeholder="نبذة عنك" multiline />
          <Input testID="city" value={city} onChangeText={setCity} placeholder="المدينة" icon="location" />
          <Input testID="exp" value={exp} onChangeText={setExp} placeholder="سنوات الخبرة" keyboardType="number-pad" icon="ribbon" />
        </View>

        <Text style={[styles.sectionLabel, { marginTop: SPACING.lg }]}>التخصص</Text>
        <View style={styles.catGrid}>
          {categories.map((c) => {
            const active = catId === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                onPress={() => setCatId(c.id)}
                testID={`cat-pick-${c.name_en}`}
                style={[styles.catCard, active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}
              >
                <Ionicons name={categoryIonIcon(c.icon)} size={20} color={active ? COLORS.gold : COLORS.primary} />
                <Text style={[styles.catText, { color: active ? COLORS.textInverse : COLORS.textPrimary }]}>{c.name_ar}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.galleryHead}>
          <Text style={styles.sectionLabel}>ألبوم الأعمال</Text>
          <Button testID="add-gallery" small variant="secondary" label="إضافة صورة" icon="add" onPress={pickGalleryImage} />
        </View>
        <View style={styles.gallery}>
          {gallery.length === 0 && <Text style={styles.empty}>لم تضف أي صور بعد</Text>}
          {gallery.map((g, i) => (
            <View key={i} style={styles.galleryItem}>
              <Image source={{ uri: g }} style={styles.galleryImg} />
              <TouchableOpacity
                testID={`remove-gallery-${i}`}
                onPress={() => setGallery((gs) => gs.filter((_, idx) => idx !== i))}
                style={styles.galleryRemove}
              >
                <Ionicons name="close" size={14} color={COLORS.textInverse} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <Button testID="save-profile" label="حفظ التغييرات" onPress={save} loading={saving} style={{ marginTop: SPACING.lg }} />
        <Button testID="logout" label="تسجيل الخروج" variant="danger" icon="log-out" onPress={onLogout} style={{ marginTop: SPACING.md }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", marginBottom: SPACING.lg },
  avatarEdit: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontFamily: FONTS.h2, fontSize: 22, color: COLORS.textPrimary },
  sub: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textSecondary },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warning + "22",
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  pendingText: { fontFamily: FONTS.bodyBold, color: COLORS.warning, fontSize: 12 },
  sectionLabel: { fontFamily: FONTS.bodyBold, color: COLORS.textPrimary, fontSize: 15, marginBottom: SPACING.sm },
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
    ...SHADOWS.sm,
  },
  catText: { fontFamily: FONTS.bodyMedium, fontSize: 12 },
  galleryHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: SPACING.lg, marginBottom: SPACING.sm },
  gallery: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  empty: { fontFamily: FONTS.body, color: COLORS.textSecondary, fontSize: 13 },
  galleryItem: { width: "30%", aspectRatio: 1, position: "relative" },
  galleryImg: { width: "100%", height: "100%", borderRadius: 10, backgroundColor: COLORS.surfaceAlt },
  galleryRemove: {
    position: "absolute",
    top: 4,
    left: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
