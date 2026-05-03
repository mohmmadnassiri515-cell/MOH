import React from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, FONTS, RADIUS, SPACING } from "./theme";
import { Badge } from "./ui";

export const ProductCard = ({ product, width = 170, onPress }: { product: any; width?: number; onPress?: () => void }) => {
  const router = useRouter();
  const go = () => onPress ? onPress() : router.push(`/product/${product.id}` as any);
  const hasDiscount = product.discount_price && product.discount_price < product.price;
  const discountPct = hasDiscount ? Math.round(((product.price - product.discount_price) / product.price) * 100) : 0;
  return (
    <TouchableOpacity onPress={go} activeOpacity={0.9} testID={`product-card-${product.id}`}
      style={[styles.card, { width }]}>
      <View style={styles.imgWrap}>
        {product.images?.[0] ? (
          <Image source={{ uri: product.images[0] }} style={styles.img} />
        ) : (
          <View style={[styles.img, { backgroundColor: COLORS.secondary, alignItems: "center", justifyContent: "center" }]}>
            <Ionicons name="image-outline" size={40} color={COLORS.primary} />
          </View>
        )}
        <View style={styles.badgeRow}>
          {product.is_rawnaq_exclusive && <Badge text="رونق" variant="gold" />}
          {product.is_new && <Badge text="جديد" variant="ruby" />}
          {hasDiscount && <Badge text={`-${discountPct}%`} variant="ruby" />}
        </View>
      </View>
      <View style={{ padding: 10 }}>
        <Text numberOfLines={2} style={styles.name}>{product.name}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{(product.discount_price ?? product.price).toFixed(2)} $</Text>
          {hasDiscount && <Text style={styles.oldPrice}>{product.price.toFixed(2)}</Text>}
        </View>
        {product.rating > 0 && (
          <View style={styles.rating}>
            <Ionicons name="star" size={12} color={COLORS.accent} />
            <Text style={styles.ratingText}>{product.rating} ({product.reviews_count})</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: RADIUS.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 8,
  },
  imgWrap: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: COLORS.secondary,
    position: "relative",
  },
  img: { width: "100%", height: "100%" },
  badgeRow: {
    position: "absolute",
    top: 8,
    right: 8,
    flexDirection: "row-reverse",
    gap: 4,
    flexWrap: "wrap",
    maxWidth: "90%",
  },
  name: {
    fontSize: FONTS.size.sm,
    fontWeight: "600",
    color: COLORS.textPrimary,
    textAlign: "right",
    marginBottom: 6,
    minHeight: 36,
  },
  priceRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  price: {
    fontSize: FONTS.size.md,
    fontWeight: "800",
    color: COLORS.primary,
  },
  oldPrice: {
    fontSize: FONTS.size.xs,
    color: COLORS.textMuted,
    textDecorationLine: "line-through",
  },
  rating: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 3,
    marginTop: 4,
  },
  ratingText: {
    fontSize: FONTS.size.xs,
    color: COLORS.textSecondary,
  },
});
