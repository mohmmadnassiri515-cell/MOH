import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Dimensions, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { COLORS, FONTS, RADIUS, SPACING } from "../../src/theme";
import { Button, Input, Badge } from "../../src/ui";
import { useCart } from "../../src/CartContext";
import { useAuth } from "../../src/AuthContext";
import { ProductCard } from "../../src/ProductCard";

const { width } = Dimensions.get("window");

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const { user, refreshUser } = useAuth();
  const [product, setProduct] = useState<any>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [reviews, setReviews] = useState<any[]>([]);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inWishlist, setInWishlist] = useState(false);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${id}`);
      setProduct(data);
      const [revs, rel] = await Promise.all([
        api.get(`/products/${id}/reviews`),
        api.get(`/products`, { params: { category_id: data.category_id, limit: 6 } }),
      ]);
      setReviews(revs.data);
      setRelated(rel.data.filter((p: any) => p.id !== id));
      setInWishlist(user?.wishlist?.includes(id!) || false);
    } catch (e) { console.log(e); }
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { load(); }, [id]));

  const toggleWishlist = async () => {
    if (!product) return;
    try {
      if (inWishlist) {
        await api.delete(`/wishlist/${product.id}`);
        setInWishlist(false);
      } else {
        await api.post(`/wishlist/${product.id}`);
        setInWishlist(true);
      }
      refreshUser();
    } catch {}
  };

  const handleAddToCart = async () => {
    if (!product) return;
    await addItem({
      product_id: product.id,
      name: product.name,
      image: product.images[0] || "",
      price: product.discount_price || product.price,
    });
    Alert.alert("✓ تمت الإضافة", `تمت إضافة ${product.name} إلى السلة`);
  };

  const submitReview = async () => {
    if (!reviewText.trim()) return;
    try {
      await api.post("/reviews", { product_id: product.id, rating: reviewRating, comment: reviewText });
      setReviewText(""); setReviewOpen(false); setReviewRating(5);
      load();
    } catch {
      Alert.alert("خطأ", "فشل إرسال المراجعة");
    }
  };

  if (loading || !product) {
    return <SafeAreaView style={styles.c}><ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 100 }} /></SafeAreaView>;
  }

  const hasDiscount = product.discount_price && product.discount_price < product.price;

  return (
    <SafeAreaView style={styles.c} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Top bar */}
        <View style={styles.topbar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={toggleWishlist} testID="toggle-wishlist">
            <Ionicons name={inWishlist ? "heart" : "heart-outline"} size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {/* Image gallery */}
        <View>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setImgIdx(Math.round(e.nativeEvent.contentOffset.x / width))}
          >
            {product.images.map((img: string, i: number) => (
              <Image key={i} source={{ uri: img }} style={{ width, height: width * 0.9, backgroundColor: COLORS.secondary }} />
            ))}
          </ScrollView>
          {product.images.length > 1 && (
            <View style={styles.dots}>
              {product.images.map((_: any, i: number) => (
                <View key={i} style={[styles.dot, i === imgIdx && styles.dotActive]} />
              ))}
            </View>
          )}
        </View>

        <View style={styles.body}>
          {/* Badges */}
          <View style={styles.badges}>
            {product.is_rawnaq_exclusive && <Badge text="✨ رونق الحصرية" variant="gold" />}
            {product.is_best_seller && <Badge text="الأكثر مبيعاً" variant="ruby" />}
            {product.is_new && <Badge text="جديد" variant="ruby" />}
          </View>

          {product.brand ? <Text style={styles.brand}>{product.brand}</Text> : null}
          <Text style={styles.name}>{product.name}</Text>

          {/* Rating */}
          {product.rating > 0 && (
            <View style={styles.ratingRow}>
              {[1, 2, 3, 4, 5].map(i => (
                <Ionicons key={i} name={i <= Math.round(product.rating) ? "star" : "star-outline"} size={16} color={COLORS.accent} />
              ))}
              <Text style={styles.ratingText}>{product.rating} ({product.reviews_count} مراجعة)</Text>
            </View>
          )}

          {/* Price */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>{(product.discount_price || product.price).toFixed(2)} $</Text>
            {hasDiscount && <Text style={styles.oldPrice}>{product.price.toFixed(2)} $</Text>}
            {hasDiscount && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>-{Math.round(((product.price - product.discount_price) / product.price) * 100)}%</Text>
              </View>
            )}
          </View>

          {product.stock > 0 ? (
            <Text style={styles.stockOk}>✓ متوفر ({product.stock} قطعة)</Text>
          ) : (
            <Text style={styles.stockOut}>غير متوفر حالياً</Text>
          )}

          <View style={styles.divider} />

          {product.description ? (
            <>
              <Text style={styles.sectionTitle}>الوصف</Text>
              <Text style={styles.desc}>{product.description}</Text>
            </>
          ) : null}

          {product.usage ? (
            <>
              <Text style={styles.sectionTitle}>طريقة الاستخدام</Text>
              <Text style={styles.desc}>{product.usage}</Text>
            </>
          ) : null}

          <View style={styles.divider} />

          {/* Reviews */}
          <View style={styles.reviewsHeader}>
            <Text style={styles.sectionTitle}>المراجعات ({reviews.length})</Text>
            <TouchableOpacity onPress={() => setReviewOpen(!reviewOpen)}>
              <Text style={styles.addReview}>+ أضيفي مراجعة</Text>
            </TouchableOpacity>
          </View>

          {reviewOpen && (
            <View style={styles.reviewForm}>
              <Text style={styles.label}>التقييم</Text>
              <View style={{ flexDirection: "row-reverse", gap: 6, marginBottom: 10 }}>
                {[1, 2, 3, 4, 5].map(i => (
                  <TouchableOpacity key={i} onPress={() => setReviewRating(i)}>
                    <Ionicons name={i <= reviewRating ? "star" : "star-outline"} size={28} color={COLORS.accent} />
                  </TouchableOpacity>
                ))}
              </View>
              <Input value={reviewText} onChangeText={setReviewText} placeholder="شاركينا رأيك..." multiline />
              <Button title="إرسال" onPress={submitReview} small />
            </View>
          )}

          {reviews.map(r => (
            <View key={r.id} style={styles.reviewItem}>
              <View style={styles.reviewHead}>
                <Text style={styles.reviewName}>{r.user_name}</Text>
                <View style={{ flexDirection: "row-reverse" }}>
                  {[1, 2, 3, 4, 5].map(i => (
                    <Ionicons key={i} name={i <= r.rating ? "star" : "star-outline"} size={12} color={COLORS.accent} />
                  ))}
                </View>
              </View>
              <Text style={styles.reviewText}>{r.comment}</Text>
            </View>
          ))}

          {/* Related */}
          {related.length > 0 && (
            <>
              <View style={styles.divider} />
              <Text style={styles.sectionTitle}>قد يعجبك أيضاً</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 10 }}>
                {related.map(p => (
                  <View key={p.id} style={{ marginLeft: 12 }}>
                    <ProductCard product={p} width={150} />
                  </View>
                ))}
              </ScrollView>
            </>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button title="أضف إلى السلة 🛍️" onPress={handleAddToCart} disabled={product.stock === 0} testID="add-to-cart" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, backgroundColor: COLORS.background },
  topbar: {
    position: "absolute", top: 50, left: 0, right: 0, zIndex: 10,
    flexDirection: "row-reverse", justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.95)",
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3,
  },
  dots: { position: "absolute", bottom: 10, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.6)" },
  dotActive: { backgroundColor: COLORS.primary, width: 20 },
  body: { padding: SPACING.md },
  badges: { flexDirection: "row-reverse", gap: 6, flexWrap: "wrap", marginBottom: 8 },
  brand: { color: COLORS.accent, fontSize: FONTS.size.sm, fontWeight: "700", textAlign: "right" },
  name: { fontSize: FONTS.size.xxl, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginTop: 4 },
  ratingRow: { flexDirection: "row-reverse", alignItems: "center", gap: 4, marginTop: 8 },
  ratingText: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, marginRight: 4 },
  priceRow: { flexDirection: "row-reverse", alignItems: "center", gap: 10, marginTop: 12 },
  price: { fontSize: FONTS.size.hero, color: COLORS.primary, fontWeight: "900" },
  oldPrice: { fontSize: FONTS.size.md, color: COLORS.textMuted, textDecorationLine: "line-through" },
  discountBadge: { backgroundColor: COLORS.primary, paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },
  discountText: { color: "#fff", fontSize: FONTS.size.xs, fontWeight: "800" },
  stockOk: { color: COLORS.success, marginTop: 8, fontWeight: "700", textAlign: "right" },
  stockOut: { color: COLORS.destructive, marginTop: 8, fontWeight: "700", textAlign: "right" },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: SPACING.md },
  sectionTitle: { fontSize: FONTS.size.lg, fontWeight: "900", color: COLORS.textPrimary, textAlign: "right", marginTop: 4, marginBottom: 6 },
  desc: { fontSize: FONTS.size.md, color: COLORS.textSecondary, lineHeight: 24, textAlign: "right" },
  reviewsHeader: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  addReview: { color: COLORS.primary, fontWeight: "700" },
  reviewForm: { backgroundColor: COLORS.secondary, padding: SPACING.md, borderRadius: RADIUS.xl, marginTop: 8 },
  label: { fontSize: FONTS.size.sm, color: COLORS.textSecondary, fontWeight: "600", textAlign: "right", marginBottom: 4 },
  reviewItem: {
    backgroundColor: "#fff", padding: SPACING.md, borderRadius: RADIUS.xl, marginTop: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  reviewHead: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  reviewName: { fontWeight: "800", color: COLORS.textPrimary },
  reviewText: { color: COLORS.textSecondary, marginTop: 4, textAlign: "right" },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: "#fff", padding: SPACING.md,
    borderTopWidth: 1, borderColor: COLORS.border,
  },
});
