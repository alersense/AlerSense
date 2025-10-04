// app/uvindexdetails.tsx
import { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

/* ───────────────────── Types ───────────────────── */
type DayKey = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
const DAY_KEYS: DayKey[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* ───────────────────── Deterministic RNG (seeded) ───────────────────── */
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/* ───────────────────── UV simulator ─────────────────────
   - sunrise/sunset: hours (e.g., 6.3 → 06:18)
   - peak: target midday peak (0..11)
   - cloudFn(h): 0 (clear) .. 1 (overcast), reduces UV
   - reflect: 0..0.25 (water/sand/snow reflection)
   Returns 25 points for hours 0..24
-------------------------------------------------------------------- */
function simulateDayUV(params: {
  sunrise: number;
  sunset: number;
  peak: number;       // 0..11
  cloudFn: (h: number) => number;
  reflect: number;    // 0..0.25
  seed: number;       // for tiny noise
}) {
  const { sunrise, sunset, peak, cloudFn, reflect, seed } = params;
  const noise = mulberry32(seed);
  const arr: number[] = [];

  // exponent shapes the curve (1 = pure sine, >1 sharper noon)
  const expo = 1.15;

  for (let h = 0; h <= 24; h++) {
    let v = 0;

    if (h >= sunrise && h <= sunset) {
      // normalized day progress 0..1
      const t = (h - sunrise) / (sunset - sunrise);
      // solar-like curve: sin(pi * t) in [0..1]
      const solar = Math.sin(Math.PI * t);
      // cloud attenuation (0 clear → 1 heavy): reduce up to ~70%
      const cloud = clamp(cloudFn(h), 0, 1);
      const atten = 1 - 0.7 * cloud;

      // reflection boost (0..+25%), stronger near midday
      const refl = 1 + reflect * Math.pow(solar, 1.8);

      v = peak * Math.pow(Math.max(0, solar), expo) * atten * refl;

      // tiny deterministic noise so çizgi “ölü” durmasın
      v += (noise() - 0.5) * 0.15;
    }

    arr.push(clamp(v, 0, 11));
  }
  return arr;
}

/* ───────────────────── Weekly demo data (no API) ─────────────────────
   Her gün için farklı gün doğumu/batımı, bulut paterni, yansıma ve tepe UV
-------------------------------------------------------------------- */
function gaussian(x: number, mu: number, sigma: number) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

function cloudPatternForDay(dayIdx: number) {
  // 0..24 saat için bulutluluk fonksiyonu üret (0..1)
  // sabah/öğle/akşam bulut kabarcıkları
  return (h: number) => {
    const m1 = 9 + (dayIdx % 2 ? 0.3 : -0.2);
    const m2 = 13.2 + ((dayIdx + 1) % 3) * 0.4;
    const m3 = 17 + (dayIdx % 3 ? -0.2 : 0.5);
    const a1 = 0.25 + (dayIdx % 2) * 0.1; // sabah
    const a2 = 0.35 - (dayIdx % 3) * 0.1; // öğle
    const a3 = 0.2 + ((dayIdx + 2) % 3) * 0.08; // akşam
    return clamp(
      a1 * gaussian(h, m1, 1.4) +
      a2 * gaussian(h, m2, 2.0) +
      a3 * gaussian(h, m3, 1.6),
      0, 1
    );
  };
}

function makeWeeklyUV(): Record<DayKey, number[]> {
  const baseSunrise = 6.1; // ~06:06
  const baseSunset = 19.1; // ~19:06

  const out: Record<DayKey, number[]> = {} as any;

  DAY_KEYS.forEach((d, idx) => {
    const rand = mulberry32(1234 + idx);
    const sunrise = baseSunrise + (rand() - 0.5) * 0.8; // 5.7..6.5
    const sunset = baseSunset + (rand() - 0.5) * 0.8;   // 18.7..19.5
    const peak = 6 + (rand() - 0.5) * 4;               // 4..8 (bazı günler daha yüksek)
    const reflect = 0.05 + (rand() * 0.2);             // 0.05..0.25
    const cloudFn = cloudPatternForDay(idx);

    out[d] = simulateDayUV({
      sunrise,
      sunset,
      peak: clamp(peak, 2.5, 10.5),
      cloudFn,
      reflect,
      seed: 9900 + idx,
    });
  });

  return out;
}

const weeklyUV = makeWeeklyUV();

const UV_BANDS = [
  { from: 0,  to: 2,   label: "Low",       color: "#4CAF50" },
  { from: 2,  to: 5,   label: "Moderate",  color: "#FFEB3B" },
  { from: 5,  to: 7,   label: "High",      color: "#FFA726" },
  { from: 7,  to: 10,  label: "Very High", color: "#EF5350" },
  { from: 10, to: 11.1,label: "Extreme",   color: "#8E24AA" },
] as const;

const uvLevelFor = (v: number) => {
  if (v < 2)   return UV_BANDS[0];
  if (v < 5)   return UV_BANDS[1];
  if (v < 7)   return UV_BANDS[2];
  if (v < 10)  return UV_BANDS[3];
  return UV_BANDS[4];
};

/* ───────────────────── Chart helpers ───────────────────── */
const Y_MAX = 11;
const TICKS_Y = Array.from({ length: 12 }, (_, i) => i); // 0..11 tüm değerler
const TICKS_X = [0, 6, 12, 18, 24];

const hourToLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

type ChartProps = { data: number[]; width: number; height?: number };

function UVLineChart({ data, width, height = 220 }: ChartProps) {
  const PAD_L = 40;
  const PAD_B = 22;
  const PAD_T = 12;
  const PAD_R = 10;
  const w = width - PAD_L - PAD_R;
  const h = height - PAD_T - PAD_B;

  const x = (hour: number) => PAD_L + (hour / 24) * w;
  const y = (val: number) => PAD_T + (1 - val / Y_MAX) * h;

  // çizgi path
  const path = useMemo(
    () => data.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(v)}`).join(" "),
    [data, width, height]
  );

  // tepe noktası
  const { peakHour, peakVal } = useMemo(() => {
    let ph = 0, pv = -1;
    data.forEach((v, i) => { if (v > pv) { pv = v; ph = i; } });
    return { peakHour: ph, peakVal: pv };
  }, [data]);

  return (
    <Svg width={width} height={height}>
      {/* kart arkaplanı */}
      <Rect x={0} y={0} width={width} height={height} fill="#fff" rx={12} />

      {/* UV seviye bantları */}
      {UV_BANDS.map((b, i) => {
        const y1 = y(b.to);
        const y2 = y(b.from);
        return (
          <Rect
            key={i}
            x={PAD_L}
            y={y1}
            width={w}
            height={Math.max(0, y2 - y1)}
            fill={b.color}
            opacity={0.12}
          />
        );
      })}

      {/* Y grid + değerler */}
      <G>
        {TICKS_Y.map((t) => (
          <G key={`hy-${t}`}>
            <Line
              x1={PAD_L}
              y1={y(t)}
              x2={width - PAD_R}
              y2={y(t)}
              stroke={t === 0 ? "#C7C7C7" : "#E8E8E8"}
              strokeDasharray={t === 0 ? "0" : "4 4"}
              strokeWidth={1}
            />
            <SvgText
              x={PAD_L - 6}
              y={y(t) + 4}
              fontSize={10}
              textAnchor="end"
              fill="#5a5a5a"
            >
              {t}
            </SvgText>
          </G>
        ))}
      </G>

      {/* X grid + saat etiketleri */}
      <G>
        {TICKS_X.map((t) => (
          <G key={`vx-${t}`}>
            <Line
              x1={x(t)}
              y1={PAD_T}
              x2={x(t)}
              y2={PAD_T + h}
              stroke="#f0f0f0"
              strokeWidth={1}
            />
            <SvgText
              x={x(t)}
              y={PAD_T + h + 14}
              fontSize={10}
              textAnchor="middle"
              fill="#5a5a5a"
            >
              {String(t).padStart(2, "0")}
            </SvgText>
          </G>
        ))}
      </G>

      {/* UV çizgisi */}
      <Path d={path} fill="none" stroke="#2b8a7e" strokeWidth={2.5} />

      {/* Tepe marker */}
      <G>
        <Line
          x1={x(peakHour)}
          y1={y(0)}
          x2={x(peakHour)}
          y2={y(peakVal)}
          stroke="#c2e7e2"
          strokeDasharray="4 4"
        />
        <Circle cx={x(peakHour)} cy={y(peakVal)} r={4} fill="#2b8a7e" />
        <Rect
          x={x(peakHour) - 40}
          y={y(peakVal) - 28}
          width={80}
          height={18}
          rx={4}
          fill="#2b8a7e"
        />
        <SvgText
          x={x(peakHour)}
          y={y(peakVal) - 15}
          fill="#fff"
          fontSize={10}
          textAnchor="middle"
        >
          {`${hourToLabel(peakHour)} • ${peakVal.toFixed(1)} (${uvLevelFor(
            peakVal
          ).label})`}
        </SvgText>
      </G>
    </Svg>
  );
}

/* ───────────────────── Screen ───────────────────── */
export default function UVIndexDetailsScreen() {
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<DayKey>("Mon");

  // Summary (daylight average: first >0 to first back-to-0)
  const summary = useMemo(() => {
    const arr = weeklyUV[selected];
    const now = arr[new Date().getHours()]?.toFixed(1) ?? "-";

    let maxV = -1, maxH = 0;
    arr.forEach((v, i) => { if (v > maxV) { maxV = v; maxH = i; } });

    // daylight window
    const EPS = 0.05;
    let start = arr.findIndex(v => v > EPS);
    if (start === -1) start = 0;
    let lastNonZero = -1;
    for (let i = start; i < arr.length; i++) if (arr[i] > EPS) lastNonZero = i;
    let end = lastNonZero === -1 ? arr.length - 1 : lastNonZero;

    const slice = arr.slice(start, end + 1);
    const avg = slice.length ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;

    // safer windows <3
    let morningSafeEnd = -1;
    for (let i = 0; i <= 11; i++) if (arr[i] < 3) morningSafeEnd = i;
    let eveningSafeStart = -1;
    for (let i = 15; i <= 24; i++) if (arr[i] < 3) { eveningSafeStart = i; break; }

    const safer =
      morningSafeEnd >= 0 && eveningSafeStart >= 0
        ? `Safer windows are typically before ${hourToLabel(morningSafeEnd + 1)} and after ${hourToLabel(eveningSafeStart)} when UV stays < 3.`
        : `Safer windows are when UV stays below 3 (usually early morning and late afternoon).`;

    // sustained high (≥6)
    let maxStreak = 0, cur = 0;
    arr.forEach(v => { cur = v >= 6 ? cur + 1 : 0; maxStreak = Math.max(maxStreak, cur); });

    return [
      `Current UV around ${now}. Peak near ${hourToLabel(maxH)} at ${maxV.toFixed(1)}.`,
      `Daylight average ≈ ${avg.toFixed(1)} (from ${hourToLabel(start)} to ${hourToLabel(end)}). ${maxStreak >= 2 ? `High (6+) conditions last about ${maxStreak}h around midday.` : `Limited high exposure expected.`}`,
      safer,
    ];
  }, [selected]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>UV Details</Text>

      {/* Weekday chips */}
      <View style={styles.weekRow}>
        {DAY_KEYS.map((d) => {
          const active = selected === d;
          return (
            <TouchableOpacity key={d} onPress={() => setSelected(d)} style={[styles.dayChip, active && styles.dayChipActive]}>
              <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>{d}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Chart */}
      <View style={styles.chartCard}>
        <UVLineChart data={weeklyUV[selected]} width={width - 32} />
      </View>

      {/* Details under chart */}
      <View style={styles.detailsCard}>
        <Text style={styles.blockTitle}>Today’s Overview</Text>
        {summary.map((s, i) => (
          <Text key={i} style={styles.p}>{s}</Text>
        ))}
        <Text style={styles.foot}>Source: demo generator • Axis: X=hours (00→24), Y=UV (0–11)</Text>
      </View>
    </ScrollView>
  );
}
 
/* ───────────────────── Styles ───────────────────── */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#7DAAA5" },
  title: { color: "#fff", fontWeight: "800", fontSize: 20, textAlign: "center", marginTop: 12, marginBottom: 8 },
  weekRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, marginBottom: 10 },
  dayChip: { backgroundColor: "rgba(255,255,255,0.25)", paddingVertical: 8, paddingHorizontal: 10, borderRadius: 24, minWidth: 42, alignItems: "center" },
  dayChipActive: { backgroundColor: "#fff" },
  dayChipText: { color: "#eaf5f3", fontWeight: "600" },
  dayChipTextActive: { color: "#2b8a7e" },
  chartCard: { backgroundColor: "#ffffff", marginHorizontal: 16, borderRadius: 12, padding: 8, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 6, elevation: 2 },
  detailsCard: { backgroundColor: "#ffffff", marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16 },
  blockTitle: { fontWeight: "700", marginBottom: 8, color: "#2b2b2b" },
  p: { color: "#444", marginBottom: 6, lineHeight: 20 },
  foot: { color: "#777", marginTop: 6, fontSize: 12 },
});