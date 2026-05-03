import React from "react";
import { View } from "react-native";
import Svg, { Polyline, Line } from "react-native-svg";
import { C } from "../src/theme";

type Props = {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  min?: number;
  max?: number;
};

export default function Sparkline({
  data,
  width = 280,
  height = 80,
  color = C.primary,
  min,
  max,
}: Props) {
  if (!data || data.length < 2) {
    return <View style={{ width, height }} />;
  }
  const pad = 6;
  const lo = min ?? Math.min(...data);
  const hi = max ?? Math.max(...data);
  const range = Math.max(1, hi - lo);
  const pts = data
    .map((v, i) => {
      const x = pad + (i * (width - 2 * pad)) / (data.length - 1);
      const y = height - pad - ((v - lo) / range) * (height - 2 * pad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <Svg width={width} height={height}>
      <Line x1={0} y1={height - pad} x2={width} y2={height - pad} stroke={C.border} strokeWidth={1} />
      <Polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
