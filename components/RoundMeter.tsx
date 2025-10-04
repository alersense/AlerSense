// components/RoundMeter.tsx
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path, Polygon } from "react-native-svg";

type Band = { from: number; to: number; color: string };

const DEFAULT_BANDS: Band[] = [
  { from: 0,  to: 20,  color: "#4CAF50" },  // Very Good (yeşil)
  { from: 20, to: 40,  color: "#8BC34A" },  // Good (açık yeşil)
  { from: 40, to: 60,  color: "#FFEB3B" },  // Moderate (sarı)
  { from: 60, to: 80,  color: "#FF9800" },  // Poor (turuncu)
  { from: 80, to: 100, color: "#F44336" },  // Very Poor (kırmızı)
];


type Props = {
  value: number;           // 0..max (AQI için 0..500)
  max?: number;
  width?: number;
  height?: number;
  radius?: number;
  strokeWidth?: number;
  bands?: Band[];
};

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

function aqiCategory(value: number) {
  if (value <= 20)  return { label: "Very Good" };
  if (value <= 40)  return { label: "Good" };
  if (value <= 60)  return { label: "Moderate" };
  if (value <= 80)  return { label: "Poor" };
  return { label: "Very Poor" };
}


/** 0° = sağ, 90° = yukarı olacak şekilde, saat yönünde yay çizer (startDeg > endDeg) */
function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const sr = (Math.PI / 180) * startDeg;
  const er = (Math.PI / 180) * endDeg;
  const sx = cx + r * Math.cos(sr);
  const sy = cy - r * Math.sin(sr);
  const ex = cx + r * Math.cos(er);
  const ey = cy - r * Math.sin(er);
  const largeArc = startDeg - endDeg > 180 ? 1 : 0;
  const sweep = 1; // saat yönü
  return `M ${sx} ${sy} A ${r} ${r} 0 ${largeArc} ${sweep} ${ex} ${ey}`;
}

export default function RoundMeter({
  value,
  max = 100, // 👈 500 değil artık 100
  width = 280,
  height = 170,
  radius = 100,
  strokeWidth = 18,
  bands = DEFAULT_BANDS,
}: Props)
{
  const cx = width / 2;
  const cy = radius + strokeWidth / 2 + 14; // taban çizgisi
  const v = clamp(value, 0, max);

  // Gri track (tam yarım daire)
  const track = arcPath(cx, cy, radius, 180, 0);

  // Renkli bantlar: her biri ayrı path
  const bandPaths = bands.map((b, i) => {
    const startDeg = 180 - (b.from / max) * 180;
    const endDeg   = 180 - (b.to   / max) * 180;
    return (
      <Path
        key={i}
        d={arcPath(cx, cy, radius, startDeg, endDeg)}
        stroke={b.color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="butt"
      />
    );
  });

  // İğne (ok)
  const ang = 180 - (v / max) * 180;
  const rad = (Math.PI / 180) * ang;
  const tipX  = cx + (radius - 2)  * Math.cos(rad);
  const tipY  = cy - (radius - 2)  * Math.sin(rad);
  const baseX = cx + (radius - 22) * Math.cos(rad);
  const baseY = cy - (radius - 22) * Math.sin(rad);
  const perp  = rad + Math.PI / 2;
  const w = 6;
  const blX = baseX + w * Math.cos(perp);
  const blY = baseY - w * Math.sin(perp);
  const brX = baseX - w * Math.cos(perp);
  const brY = baseY + w * Math.sin(perp);

  const cat = aqiCategory(v);
  const bandColor = bands.find(b => v >= b.from && v < b.to)?.color ?? "#2D2D2D";
  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={width} height={height}>
        <Path d={track} stroke="#E6E6E6" strokeWidth={strokeWidth} fill="none" />
        {bandPaths}
        <Line x1={cx} y1={cy} x2={tipX} y2={tipY} stroke="#2D2D2D" strokeWidth={3} />
        <Polygon points={`${tipX},${tipY} ${blX},${blY} ${brX},${brY}`} fill="#2D2D2D" />
        <Circle cx={cx} cy={cy} r={4} fill="#2D2D2D" />
      </Svg>
      <Text style={{ marginTop: 8, fontWeight: "600", color: "#2D2D2D" }}>
      AQI: {Math.round(v)} — <Text style={{ fontWeight: "800" }}>{cat.label}</Text>
    </Text>
    </View>
  );
}