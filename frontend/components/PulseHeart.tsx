import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { C } from "../src/theme";

type Props = {
  size?: number;
  color?: string;
  bpm?: number;
};

export default function PulseHeart({ size = 80, color = C.sosRed, bpm = 72 }: Props) {
  const scale = useSharedValue(1);
  const ringScale = useSharedValue(0);
  const ringOpacity = useSharedValue(0);

  useEffect(() => {
    const duration = Math.max(280, 60000 / Math.max(40, bpm));
    scale.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: duration * 0.25, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: duration * 0.45, easing: Easing.inOut(Easing.quad) }),
        withTiming(1.08, { duration: duration * 0.15 }),
        withTiming(1, { duration: duration * 0.15 })
      ),
      -1,
      false
    );
    ringScale.value = withRepeat(
      withTiming(1.9, { duration: duration * 1.0, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: duration * 0.1 }),
        withTiming(0, { duration: duration * 0.9 })
      ),
      -1,
      false
    );
  }, [bpm, scale, ringScale, ringOpacity]);

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  return (
    <View style={[styles.wrap, { width: size * 2, height: size * 2 }]}>
      <Animated.View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: color,
          },
          ringStyle,
        ]}
      />
      <Animated.View style={heartStyle}>
        <Ionicons name="heart" size={size} color={color} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", borderWidth: 3 },
});
