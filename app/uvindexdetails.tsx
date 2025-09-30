// app/uvindexdetails.tsx
import { getCoords, getUVandPollen, UVPollenPoint } from "@/services/openMeteo";
import { useEffect, useMemo, useState } from "react";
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

/* ───────────────────── Chart helpers ───────────────────── */
const Y_MAX = 11;
const TICKS_Y = Array.from({ length: 12 }, (_, i) => i); // 0..11 tüm değerler
const TICKS_X = [0, 6, 12, 18, 24];
const hourToLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/* ───────────────────── UV haftalık veri (API’den) ───────────────────── */
async function makeWeeklyUV(): Promise<Record<DayKey, number[]>> {
  const { lat, lon } = getCoords();
  const points: UVPollenPoint[] = await getUVandPollen(lat, lon);

  if (!points || points.length === 0) {
    console.warn("No UV data received, using dummy data");
    return {
      Mon: Array(25).fill(0),
      Tue: Array(25).fill(0),
      Wed: Array(25).fill(0),
      Thu: Array(25).fill(0),
      Fri: Array(25).fill(0),
      Sat: Array(25).fill(0),
      Sun: Array(25).fill(0),
    };
  }

  const week: Record<DayKey, number[]> = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] };

  points.forEach((p) => {
    const d = new Date(p.time);
    const day = d.toLocaleDateString("en-US", { weekday: "short" }) as DayKey;
    const h = d.getHours();
    // uv_index varsa onu, yoksa clear sky'ı, o da yoksa 0 al
    week[day][h] = p.uv_index ?? p.uv_index_clear_sky ?? 0;
  });

  (Object.keys(week) as DayKey[]).forEach((day) => {
    for (let h = 0; h <= 24; h++) {
      if (typeof week[day][h] !== "number") {
        week[day][h] = 0;
      }
    }
  });

  return week;
}

/* ───────────────────── Chart component ───────────────────── */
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

  const path = useMemo(
    () => data.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(v)}`).join(" "),
    [data, width, height]
  );

  const { peakHour, peakVal } = useMemo(() => {
    let ph = 0, pv = -1;
    data.forEach((v, i) => { if (v > pv) { pv = v; ph = i; } });
    return { peakHour: ph, peakVal: pv };
  }, [data]);

  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height} fill="#fff" rx={12} />

      {/* Y grid */}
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
            <SvgText x={PAD_L - 6} y={y(t) + 4} fontSize={10} textAnchor="end" fill="#5a5a5a">
              {t}
            </SvgText>
          </G>
        ))}
      </G>

      {/* X grid */}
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

      {/* UV çizgisi */}
      <Path d={path} fill="none" stroke="#2b8a7e" strokeWidth={2.5} />

      {/* Peak marker */}
      <G>
        <Line x1={x(peakHour)} y1={y(0)} x2={x(peakHour)} y2={y(peakVal)} stroke="#c2e7e2" strokeDasharray="4 4" />
        <Circle cx={x(peakHour)} cy={y(peakVal)} r={4} fill="#2b8a7e" />
        <Rect x={x(peakHour) - 24} y={y(peakVal) - 28} width={48} height={18} rx={4} fill="#2b8a7e" />
        <SvgText x={x(peakHour)} y={y(peakVal) - 15} fill="#fff" fontSize={10} textAnchor="middle">
          {`${hourToLabel(peakHour)} • ${peakVal.toFixed(1)}`}
        </SvgText>
      </G>
    </Svg>
  );
}

/* ───────────────────── Screen ───────────────────── */
export default function UVIndexDetailsScreen() {
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<DayKey>("Mon");
  const [weeklyUV, setWeeklyUV] = useState<Record<DayKey, number[]> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await makeWeeklyUV();
        setWeeklyUV(data);
      } catch (err) {
        console.error("UV fetch error:", err);
        const dummy: Record<DayKey, number[]> = DAY_KEYS.reduce((acc, d) => {
          acc[d] = Array(25).fill(0);
          return acc;
        }, {} as Record<DayKey, number[]>);
        setWeeklyUV(dummy);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Özet metin
  const summary = useMemo(() => {
    if (!weeklyUV) return ["Loading data..."];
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
  }, [selected, weeklyUV]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>UV Details</Text>

      {/* Gün butonları */}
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
        {weeklyUV ? (
          <UVLineChart data={weeklyUV[selected]} width={width - 32} />
        ) : (
          <Text style={{ textAlign: "center", color: "#444" }}>Loading chart…</Text>
        )}
      </View>

      {/* Details under chart */}
      <View style={styles.detailsCard}>
        <Text style={styles.blockTitle}>Today’s Overview</Text>
        {summary.map((s, i) => (
          <Text key={i} style={styles.p}>{s}</Text>
        ))}
        <Text style={styles.foot}>Source: Open-Meteo API • Axis: X=hours (00→24), Y=UV (0–11)</Text>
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