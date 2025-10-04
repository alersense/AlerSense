import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { getAirQuality, getCoords, type AirQualityPoint } from "../services/openMeteo";

/* ───────────────────── Types ───────────────────── */
type DayKey = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
const DAY_KEYS: DayKey[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/* ───────────────────── Fetch weekly AQI ───────────────────── */
async function makeWeeklyAirQuality(): Promise<Record<DayKey, number[]>> {
  const { lat, lon } = getCoords();
  const points: AirQualityPoint[] = await getAirQuality(lat, lon);

  if (!points || points.length === 0) {
    console.warn("No AQI data, using dummy");
    return Object.fromEntries(DAY_KEYS.map(d => [d, Array(25).fill(0)])) as Record<DayKey, number[]>;
  }

  const week: Record<DayKey, number[]> = {
    Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: []
  };

  points.forEach((p) => {
    const d = new Date(p.time);
    const day = d.toLocaleDateString("en-US", { weekday: "short" }) as DayKey;
    const h = d.getHours();
    week[day][h] = p.european_aqi ?? 0;
  });

  // eksik saatleri doldur
  (Object.keys(week) as DayKey[]).forEach((day) => {
    for (let h = 0; h <= 24; h++) {
      if (typeof week[day][h] !== "number") week[day][h] = 0;
    }
  });

  return week;
}

/* ───────────────────── Chart helpers ───────────────────── */
const Y_MAX = 100;
const TICKS_Y = [0, 20, 40, 60, 80, 100];
const TICKS_X = [0, 6, 12, 18, 24];

const EU_AQI_BANDS = [
  { from: 0, to: 20, label: "Good", color: "#4CAF50" },
  { from: 20, to: 40, label: "Fair", color: "#8BC34A" },
  { from: 40, to: 60, label: "Moderate", color: "#FFEB3B" },
  { from: 60, to: 80, label: "Poor", color: "#FF9800" },
  { from: 80, to: 100, label: "Very Poor", color: "#F44336" },
] as const;

const levelFor = (v: number) => {
  if (v <= 20) return EU_AQI_BANDS[0];
  if (v <= 40) return EU_AQI_BANDS[1];
  if (v <= 60) return EU_AQI_BANDS[2];
  if (v <= 80) return EU_AQI_BANDS[3];
  return EU_AQI_BANDS[4];
};

/* ───────────────────── Chart Component ───────────────────── */
function AQILineChart({ data, width, height = 220 }: { data: number[]; width: number; height?: number }) {
  const PAD_L = 44, PAD_B = 22, PAD_T = 10, PAD_R = 10;
  const w = width - PAD_L - PAD_R;
  const h = height - PAD_T - PAD_B;
  const x = (hour: number) => PAD_L + (hour / 24) * w;
  const y = (val: number) => PAD_T + (1 - val / Y_MAX) * h;

  const path = useMemo(() => data.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(v)}`).join(" "), [data, width, height]);

  const { peakHour, peakVal } = useMemo(() => {
    let ph = 0, pv = -1;
    data.forEach((v, i) => { if (v > pv) { pv = v; ph = i; } });
    return { peakHour: ph, peakVal: pv };
  }, [data]);

  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height} fill="#fff" rx={12} />

      {EU_AQI_BANDS.map((b, i) => {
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

      {TICKS_Y.map((t) => (
        <G key={t}>
          <Line x1={PAD_L} y1={y(t)} x2={width - PAD_R} y2={y(t)} stroke="#E8E8E8" strokeDasharray="4 4" />
          <SvgText x={PAD_L - 6} y={y(t) + 4} fontSize={10} textAnchor="end" fill="#5a5a5a">{t}</SvgText>
        </G>
      ))}

      {TICKS_X.map((t) => (
        <G key={t}>
          <Line x1={x(t)} y1={PAD_T} x2={x(t)} y2={PAD_T + h} stroke="#f0f0f0" />
          <SvgText x={x(t)} y={PAD_T + h + 14} fontSize={10} textAnchor="middle" fill="#5a5a5a">{String(t).padStart(2, "0")}</SvgText>
        </G>
      ))}

      <Path d={path} fill="none" stroke="#2b8a7e" strokeWidth={2.5} />
      <G>
        <Line x1={x(peakHour)} y1={y(0)} x2={x(peakHour)} y2={y(peakVal)} stroke="#c2e7e2" strokeDasharray="4 4" />
        <Circle cx={x(peakHour)} cy={y(peakVal)} r={4} fill="#2b8a7e" />
        <Rect x={x(peakHour) - 30} y={y(peakVal) - 28} width={60} height={18} rx={4} fill="#2b8a7e" />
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
  const [weeklyAQI, setWeeklyAQI] = useState<Record<DayKey, number[]> | null>(null);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const data = await makeWeeklyAirQuality();
        setWeeklyAQI(data);
      } catch (err) {
        console.error("AQI fetch error:", err);
        setWeeklyAQI(Object.fromEntries(DAY_KEYS.map(d => [d, Array(25).fill(0)])) as Record<DayKey, number[]>);
      }
    })();
  }, []);

  const summary = useMemo(() => {
    if (!weeklyAQI) return ["Loading data..."];
    const arr = weeklyAQI[selected];
    const now = Math.round(arr[new Date().getHours()] ?? 0);
    let maxV = -1, maxH = 0;
    arr.forEach((v, i) => { if (v > maxV) { maxV = v; maxH = i; } });
    return [
      `Current AQI: ${now} (${levelFor(now).label}).`,
      `Peak around ${hourLabel(maxH)} at ${Math.round(maxV)} (${levelFor(maxV).label}).`,
      `Daytime average ≈ ${(arr.reduce((s,v)=>s+v,0)/arr.length).toFixed(1)}.`
    ];
  }, [selected, weeklyAQI]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back-circle" size={36} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.title}>Air Quality Details</Text>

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

        <View style={styles.chartCard}>
          {weeklyAQI ? (
            <AQILineChart data={weeklyAQI[selected]} width={width - 32} />
          ) : (
            <Text style={{ textAlign: "center", color: "#444" }}>Loading chart…</Text>
          )}
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.blockTitle}>Today’s Overview</Text>
          {summary.map((s, i) => (
            <Text key={i} style={styles.p}>{s}</Text>
          ))}
          <Text style={styles.foot}>Source: Open-Meteo • Axis: X=hours (00→24), Y=European AQI (0–100)</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ───────────────────── Styles ───────────────────── */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#7DAAA5" },
  container: { flex: 1, backgroundColor: "#7DAAA5" },
  backButton: { position: "absolute", top: 16, left: 16, zIndex: 10 },
  title: { color: "#fff", fontWeight: "800", fontSize: 20, textAlign: "center", marginTop: 60, marginBottom: 8 },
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
