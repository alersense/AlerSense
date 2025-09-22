// app/airqualitydetails.tsx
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

/* ───────────────────── Utils ───────────────────── */
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

// deterministik küçük gürültü için seed’li RNG
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const gaussian = (x: number, mu: number, sigma: number) => {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
};

/* ───────────────────── AQI simülatörü (25 nokta: 0..24h) ─────────────────────
   - gece düşük baseline (15–45),
   - sabah "commute" bombesi (~8–10),
   - öğleden sonra ozon/PM tepe (~14–16),
   - akşam rüzgar/temizlenme etkisiyle düşüş,
   - rastgele küçük gürültü.
-------------------------------------------------------------------- */
function simulateAQIDay(params: {
  seed: number;
  morningCenter: number; // ~9
  afternoonCenter: number; // ~15
  morningAmp: number; // 0..120
  afternoonAmp: number; // 20..180
  baseline: number; // 10..60
}) {
  const { seed: sd, morningCenter, afternoonCenter, morningAmp, afternoonAmp, baseline } = params;
  const rand = mulberry32(sd);

  const arr: number[] = [];
  for (let h = 0; h <= 24; h++) {
    // genişlikler (sigma) günün yapısına göre
    const sigmaM = 1.8 + (rand() * 0.6); // sabah
    const sigmaA = 2.6 + (rand() * 0.9); // öğleden sonra

    // temel desen: baseline + iki tepe
    let v =
      baseline +
      morningAmp * gaussian(h, morningCenter, sigmaM) +
      afternoonAmp * gaussian(h, afternoonCenter, sigmaA);

    // akşam rüzgar/temizlenme: 17:00'den sonra yumuşak düşüş (0..−40 arası)
    if (h > 17) v -= (h - 17) * (8 + rand() * 4);

    // küçük gürültü
    v += (rand() - 0.5) * 6;

    arr.push(clamp(v, 0, 500));
  }
  return arr;
}

/* ───────────────────── Haftalık demo veri (API gelene kadar) ───────────────────── */
function makeWeeklyAQI(): Record<DayKey, number[]> {
  const out: Record<DayKey, number[]> = {} as any;
  DAY_KEYS.forEach((d, idx) => {
    const r = mulberry32(777 + idx);
    const baseline = 18 + r() * 30;                 // 18..48
    const morningAmp = 20 + r() * 90;               // 20..110
    const afternoonAmp = 60 + r() * 140;            // 60..200
    const morningCenter = 8.5 + (r() - 0.5) * 1.0;  // 8.0..9.0
    const afternoonCenter = 15 + (r() - 0.5) * 1.2; // 14.4..15.6

    out[d] = simulateAQIDay({
      seed: 9300 + idx,
      baseline,
      morningAmp,
      afternoonAmp,
      morningCenter,
      afternoonCenter,
    });
  });
  return out;
}

const weeklyAQI = makeWeeklyAQI();

/* ───────────────────── Chart helpers ───────────────────── */
const Y_MAX = 500;
const TICKS_Y = [0, 50, 100, 150, 200, 300, 400, 500]; // EPA kırılımları
const TICKS_X = [0, 6, 12, 18, 24];

// renkli seviye bantları (hafif opak arka plan)
const AQI_BANDS = [
  { from: 0, to: 50, label: "Good", color: "#66BB6A" },
  { from: 50, to: 100, label: "Moderate", color: "#FFEE58" },
  { from: 100, to: 150, label: "USG", color: "#FFA726" },
  { from: 150, to: 200, label: "Unhealthy", color: "#EF5350" },
  { from: 200, to: 300, label: "Very Unhealthy", color: "#8E24AA" },
  { from: 300, to: 500, label: "Hazardous", color: "#6D4C41" },
] as const;

const levelFor = (v: number) => {
  if (v <= 50) return AQI_BANDS[0];
  if (v <= 100) return AQI_BANDS[1];
  if (v <= 150) return AQI_BANDS[2];
  if (v <= 200) return AQI_BANDS[3];
  if (v <= 300) return AQI_BANDS[4];
  return AQI_BANDS[5];
};

type ChartProps = { data: number[]; width: number; height?: number };

function AQILineChart({ data, width, height = 240 }: ChartProps) {
  const PAD_L = 44, PAD_B = 22, PAD_T = 10, PAD_R = 10;
  const w = width - PAD_L - PAD_R;
  const h = height - PAD_T - PAD_B;

  const x = (hour: number) => PAD_L + (hour / 24) * w;
  const y = (val: number) => PAD_T + (1 - val / Y_MAX) * h;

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
      <Rect x={0} y={0} width={width} height={height} fill="#fff" rx={12} />

      {/* seviye bantları */}
      {AQI_BANDS.map((b, i) => {
        const y1 = y(b.to), y2 = y(b.from);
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

      {/* Y grid + etiketler */}
      <G>
        {TICKS_Y.map((t) => (
          <G key={`hy-${t}`}>
            <Line x1={PAD_L} y1={y(t)} x2={width - PAD_R} y2={y(t)}
                  stroke={t === 0 ? "#C7C7C7" : "#E8E8E8"}
                  strokeDasharray={t === 0 ? "0" : "4 4"} strokeWidth={1} />
            <SvgText x={PAD_L - 6} y={y(t) + 4} fontSize={10} textAnchor="end" fill="#5a5a5a">
              {t}
            </SvgText>
          </G>
        ))}
      </G>

      {/* X grid + saatler */}
      <G>
        {TICKS_X.map((t) => (
          <G key={`vx-${t}`}>
            <Line x1={x(t)} y1={PAD_T} x2={x(t)} y2={PAD_T + h} stroke="#f0f0f0" strokeWidth={1} />
            <SvgText x={x(t)} y={PAD_T + h + 14} fontSize={10} textAnchor="middle" fill="#5a5a5a">
              {String(t).padStart(2, "0")}
            </SvgText>
          </G>
        ))}
      </G>

      {/* çizgi */}
      <Path d={path} fill="none" stroke="#2b8a7e" strokeWidth={2.5} />

      {/* tepe etiketi */}
      <G>
        <Line x1={x(peakHour)} y1={y(0)} x2={x(peakHour)} y2={y(peakVal)} stroke="#c2e7e2" strokeDasharray="4 4" />
        <Circle cx={x(peakHour)} cy={y(peakVal)} r={4} fill="#2b8a7e" />
        <Rect x={x(peakHour) - 32} y={y(peakVal) - 28} width={64} height={18} rx={4} fill="#2b8a7e" />
        <SvgText x={x(peakHour)} y={y(peakVal) - 15} fill="#fff" fontSize={10} textAnchor="middle">
          {`${hourLabel(peakHour)} • ${Math.round(peakVal)} (${levelFor(peakVal).label})`}
        </SvgText>
      </G>
    </Svg>
  );
}

/* ───────────────────── Screen ───────────────────── */
export default function AirQualityDetailsScreen() {
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<DayKey>("Mon");

  const summary = useMemo(() => {
    const arr = weeklyAQI[selected];

    // current, peak
    const now = Math.round(arr[new Date().getHours()] ?? 0);
    let maxV = -1, maxH = 0;
    arr.forEach((v, i) => { if (v > maxV) { maxV = v; maxH = i; } });

    // “daytime” ortalaması: ilk >10’dan tekrar ≤10’a indiği ilk saate kadar
    const EPS = 10;
    let start = arr.findIndex((v) => v > EPS);
    if (start === -1) start = 0;
    let lastAbove = -1;
    for (let i = start; i < arr.length; i++) if (arr[i] > EPS) lastAbove = i;
    let end = lastAbove === -1 ? arr.length - 1 : lastAbove;

    const slice = arr.slice(start, end + 1);
    const avg = slice.length ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;

    // USG+ (≥101) en uzun seri
    let maxStreak = 0, cur = 0;
    arr.forEach((v) => { cur = v >= 101 ? cur + 1 : 0; maxStreak = Math.max(maxStreak, cur); });

    // “cleaner” pencereler: Good (≤50)
    let morningGoodEnd = -1;
    for (let i = 0; i <= 11; i++) if (arr[i] <= 50) morningGoodEnd = i;
    let eveningGoodStart = -1;
    for (let i = 15; i <= 24; i++) if (arr[i] <= 50) { eveningGoodStart = i; break; }

    const cleaner =
      morningGoodEnd >= 0 && eveningGoodStart >= 0
        ? `Cleaner-air windows are usually before ${hourLabel(morningGoodEnd + 1)} and after ${hourLabel(eveningGoodStart)} (Good, ≤50).`
        : `Prefer hours that remain in Good (≤50), often early morning and late evening.`;

    return [
      `Current AQI around ${now} — ${levelFor(now).label}. Peak near ${hourLabel(maxH)} at ${Math.round(maxV)} (${levelFor(maxV).label}).`,
      `Daytime average ≈ ${Math.round(avg)} (from ${hourLabel(start)} to ${hourLabel(end)}). ${maxStreak >= 2 ? `USG/Unhealthy (101+) lasts about ${maxStreak}h.` : `Limited USG/Unhealthy duration expected.`}`,
      cleaner,
    ];
  }, [selected]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>Air Quality Details</Text>

      {/* gün seçici */}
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

      {/* grafik */}
      <View style={styles.chartCard}>
        <AQILineChart data={weeklyAQI[selected]} width={width - 32} />
      </View>

      {/* özet */}
      <View style={styles.detailsCard}>
        <Text style={styles.blockTitle}>Today’s Overview</Text>
        {summary.map((s, i) => (
          <Text key={i} style={styles.p}>{s}</Text>
        ))}
        <Text style={styles.foot}>Source: demo generator • Axis: X=hours (00→24), Y=AQI (0–500)</Text>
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
