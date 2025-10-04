import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";

/* -------------------- Ortak Segmented Bar -------------------- */
type Segment = { from: number; to: number; color: string; label?: string };

function SegmentedBar({
  value,
  min = 0,
  max = 10,
  segments,
  height = 18,
  showLabels = true,
}: {
  value: number;
  min?: number;
  max?: number;
  segments: Segment[];
  height?: number;
  showLabels?: boolean;
}) {
  const [w, setW] = React.useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
  const pct = clamp((value - min) / (max - min), 0, 1);
  const leftPx = clamp(pct * w, 0, w);

  return (
    <View style={[styles.barOuter, { paddingBottom: 14 }]} onLayout={onLayout}>
      {/* iç bar: yuvarlak köşe + overflow hidden burada */}
      <View style={[styles.barInner, { height }]}>
        {segments.map((s, i) => {
          const segW = ((s.to - s.from) / (max - min)) * 100;
          return (
            <View
              key={i}
              style={{ width: `${segW}%`, height: "100%", backgroundColor: s.color }}
            />
          );
        })}
      </View>

      {/* Ok: dış kapsayıcı relative, overflow yok → artık kesilmiyor */}
      <Ionicons
        name="caret-up-outline"
        size={20}
        color="#2d2d2d"
        style={[styles.pointer, { top: height - 2, left: leftPx - 10 }]}
      />

      {showLabels && (
        <View style={styles.labelsRow}>
          {segments.map((s, i) => (
            <Text key={i} style={[styles.label, { flex: s.to - s.from }]}>
              {s.label ?? ""}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}
function uvCategory(value: number) {
  if (value < 3)   return { label: "Low",       color: "#4CAF50" };
  if (value < 6)   return { label: "Moderate",  color: "#FFEB3B" };
  if (value < 8)   return { label: "High",      color: "#FFA726" };
  if (value < 11)  return { label: "Very High", color: "#EF5350" };
  return             { label: "Extreme",   color: "#8E24AA" };
}

/* -------------------- UV Index -------------------- */
export function UVIndexBar({ value }: { value: number }) {
  const segments: Segment[] = [
    { from: 0, to: 3,  color: "#4CAF50", label: "1–2" },
    { from: 3, to: 6,  color: "#FFEB3B", label: "3–5" },
    { from: 6, to: 8,  color: "#FFA726", label: "6–7" },
    { from: 8, to: 11, color: "#EF5350", label: "8–10" },
    { from: 11, to: 12,color: "#8E24AA", label: "11+" },
  ];
  const cat = uvCategory(value);

  return (
    <View>
      <SegmentedBar value={value} min={0} max={12} segments={segments} />
      <Text style={styles.valueText}>
        UV: {value.toFixed(1)} — 
        <Text style={{ fontWeight: "700" }}>{` ${cat.label}`}</Text>
      </Text>
    </View>
  );
}

/* -------------------- Pollen Index -------------------- */
export function PollenIndexBar({ value }: { value: number }) {
  const segments: Segment[] = [
    { from: 0, to: 1, color: "#2E7D32", label: "NO" }, 
    { from: 1, to: 2, color: "#7CB342", label: "LOW" },
    { from: 2, to: 3, color: "#FBC02D", label: "MOD" },
    { from: 3, to: 4, color: "#EF6C00", label: "HIGH" },
    { from: 4, to: 5, color: "#C62828", label: "MAX" },
  ];
  return (
    <View>
      <SegmentedBar value={value} min={0} max={5} segments={segments} />
      <Text style={styles.valueText}>Pollen: {value.toFixed(1)}/5</Text>
    </View>
  );
}

/* -------------------- AQI Gauge (yarım daire) — STROKE tabanlı -------------------- */
type Band = { to: number; color: string; label: string };
const AQI_BANDS: Band[] = [
  { to: 50, color: "#66BB6A", label: "Good" },
  { to: 100, color: "#FFEE58", label: "Moderate" },
  { to: 150, color: "#FFA726", label: "USG" },
  { to: 200, color: "#EF5350", label: "Unhealthy" },
  { to: 300, color: "#8E24AA", label: "Very Unhealthy" },
  { to: 500, color: "#6D4C41", label: "Hazardous" },
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

// saat yönünde (start> end) bir yay için path (stroke çizilecek)
function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const sweep = 1; // saat yönü
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} ${sweep} ${end.x} ${end.y}`;
}

export function AQIGauge({ value }: { value: number }) {
  const width = 260;
  const height = 150;
  const cx = width / 2;
  const cy = height - 8;
  const r = 100;
  const strokeW = 18;

  const max = 500;
  const v = Math.max(0, Math.min(max, value));

  // Bant yayları
  const arcs: { d: string; color: string }[] = [];
  let prev = 0;
  for (const b of AQI_BANDS) {
    const start = 180 - (prev / max) * 180;
    const end = 180 - (b.to / max) * 180;
    arcs.push({ d: describeArc(cx, cy, r, start, end), color: b.color });
    prev = b.to;
  }

  // İğne
  const needleAngle = 180 - (v / max) * 180;
  const tip = polarToCartesian(cx, cy, r, needleAngle);

  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={width} height={height}>
        {/* Arka plan track */}
        <Path d={describeArc(cx, cy, r, 180, 0)} stroke="#E6E6E6" strokeWidth={strokeW} fill="none" />

        {/* Renkli bantlar */}
        {arcs.map((a, i) => (
          <Path key={i} d={a.d} stroke={a.color} strokeWidth={strokeW} fill="none" strokeLinecap="butt" />
        ))}

        {/* İğne */}
        <Line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke="#2D2D2D" strokeWidth={3} />
        <Circle cx={cx} cy={cy} r={4} fill="#2D2D2D" />
      </Svg>
      <Text style={styles.valueText}>AQI: {v}</Text>
    </View>
  );
}

/* -------------------- Styles -------------------- */
const styles = StyleSheet.create({
  // dış kapsayıcı: oka yer açmak için paddingBottom var
  barOuter: {
    position: "relative",
  },
  // gerçek bar burada, yuvarlak köşe için overflow hidden burada olmalı
  barInner: {
    width: "100%",
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "#ddd",
    flexDirection: "row",
  },
  pointer: {
    position: "absolute",
  },
  labelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  label: {
    fontSize: 10,
    textAlign: "center",
    color: "#333",
  },
  valueText: {
    marginTop: 8,
    textAlign: "center",
    fontWeight: "600",
    color: "#2d2d2d",
  },
});