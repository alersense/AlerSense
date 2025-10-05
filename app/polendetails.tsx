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
import { getCoords, getUVandPollen, type UVPollenPoint } from "../services/openMeteo";

type DayKey = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
const DAY_KEYS: DayKey[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

async function makeWeeklyPollen(): Promise<Record<DayKey, number[]>> {
  const { lat, lon } = getCoords();
  const points: UVPollenPoint[] = await getUVandPollen(lat, lon);

  if (!points || points.length === 0) {
    console.warn("No pollen data received, using dummy data");
    return {
      Mon: [0,1,2,3,2,1,0,0,1,2,3,4,3,2,1,0,0,0,1,2,3,2,1,0,0],
      Tue: Array(25).fill(1),
      Wed: Array(25).fill(1),
      Thu: Array(25).fill(1),
      Fri: Array(25).fill(1),
      Sat: Array(25).fill(1),
      Sun: Array(25).fill(1),
    };
  }
  
  const week: Record<DayKey, number[]> = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] };

  points.forEach((p) => {
    const d = new Date(p.time);
    const day = d.toLocaleDateString("en-US", { weekday: "short" }) as DayKey;
    const h = d.getHours();

    const pollens = [
      p.alder_pollen,
      p.birch_pollen,
      p.grass_pollen,
      p.mugwort_pollen,
      p.olive_pollen,
      p.ragweed_pollen,
    ];
    const vals = pollens.filter((v) => typeof v === "number") as number[];
    const avg = vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
    week[day][h] = avg;
  });

  (Object.keys(week) as DayKey[]).forEach((day) => {
    for (let h = 0; h <= 24; h++) {
      if (typeof week[day][h] !== "number") week[day][h] = 0;
    }
  });

  return week;
}

const Y_MAX = 5;
const TICKS_Y = [0, 1, 2, 3, 4, 5];
const TICKS_X = [0, 6, 12, 18, 24];

type ChartProps = { data: number[]; width: number; height?: number };

function PollenLineChart({ data, width, height = 220 }: ChartProps) {
  const PAD_L = 40, PAD_B = 22, PAD_T = 12, PAD_R = 10;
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

  const POLLEN_BANDS = [
    { from: 0, to: 1, label: "Low", color: "#4CAF50" },
    { from: 1, to: 2, label: "Moderate", color: "#FFEB3B" },
    { from: 2, to: 3, label: "High", color: "#FF9800" },
    { from: 3, to: 4, label: "Very High", color: "#FF5722" },
    { from: 4, to: 5, label: "Extreme", color: "#F44336" },
  ];

  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height} fill="#fff" rx={12} />

      {POLLEN_BANDS.map((b, i) => {
        const y1 = y(b.to), y2 = y(b.from);
        return (
          <Rect
            key={i}
            x={PAD_L}
            y={y1}
            width={w}
            height={Math.max(0, y2 - y1)}
            fill={b.color}
            opacity={0.15}
          />
        );
      })}

      {TICKS_Y.map((t) => (
        <G key={`hy-${t}`}>
          <Line
            x1={PAD_L}
            y1={y(t)}
            x2={width - PAD_R}
            y2={y(t)}
            stroke="#E8E8E8"
            strokeDasharray="4 4"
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

      {TICKS_X.map((t) => (
        <G key={`vx-${t}`}>
          <Line
            x1={x(t)}
            y1={PAD_T}
            x2={x(t)}
            y2={PAD_T + h}
            stroke="#f0f0f0"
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

      <Path d={path} fill="none" stroke="#2b8a7e" strokeWidth={2.5} />

      <G>
        <Line x1={x(peakHour)} y1={y(0)} x2={x(peakHour)} y2={y(peakVal)} stroke="#c2e7e2" strokeDasharray="4 4" />
        <Circle cx={x(peakHour)} cy={y(peakVal)} r={4} fill="#2b8a7e" />
        <Rect x={x(peakHour) - 34} y={y(peakVal) - 28} width={70} height={18} rx={4} fill="#2b8a7e" />
        <SvgText x={x(peakHour)} y={y(peakVal) - 15} fill="#fff" fontSize={10} textAnchor="middle">
          {`${hourLabel(peakHour)} • ${peakVal.toFixed(1)}/5`}
        </SvgText>
      </G>
    </Svg>
  );
}


export default function PollenDetailsScreen() {
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<DayKey>("Mon");
  const [weeklyPollen, setWeeklyPollen] = useState<Record<DayKey, number[]> | null>(null);
  const router = useRouter(); 

  useEffect(() => {
    (async () => {
      try {
        const data = await makeWeeklyPollen();
        setWeeklyPollen(data);
      } catch (err) {
        console.error("Pollen fetch error:", err);
        setWeeklyPollen({
          Mon: Array(25).fill(1),
          Tue: Array(25).fill(1),
          Wed: Array(25).fill(1),
          Thu: Array(25).fill(1),
          Fri: Array(25).fill(1),
          Sat: Array(25).fill(1),
          Sun: Array(25).fill(1),
        });
      }
    })();
  }, []);

  const summary = useMemo(() => {
    if (!weeklyPollen) return ["Loading data..."];
    const arr = weeklyPollen[selected];
    const now = (arr[new Date().getHours()] ?? 0).toFixed(1);

    let maxV = -1, maxH = 0;
    arr.forEach((v, i) => { if (v > maxV) { maxV = v; maxH = i; } });

    const EPS = 0.1;
    let start = arr.findIndex((v) => v > EPS);
    if (start === -1) start = 0;
    let lastAbove = -1;
    for (let i = start; i < arr.length; i++) if (arr[i] > EPS) lastAbove = i;
    let end = lastAbove === -1 ? arr.length - 1 : lastAbove;

    const slice = arr.slice(start, end + 1);
    const avg = slice.length ? slice.reduce((s, v) => s + v, 0) / slice.length : 0;

    let maxStreak = 0, cur = 0;
    arr.forEach((v) => { cur = v >= 4 ? cur + 1 : 0; maxStreak = Math.max(maxStreak, cur); });

    let morningLowEnd = -1;
    for (let i = 0; i <= 11; i++) if (arr[i] < 2) morningLowEnd = i;
    let eveningLowStart = -1;
    for (let i = 15; i <= 24; i++) if (arr[i] < 2) { eveningLowStart = i; break; }

    const lower =
      morningLowEnd >= 0 && eveningLowStart >= 0
        ? `Lower-exposure windows are usually before ${hourLabel(morningLowEnd + 1)} and after ${hourLabel(eveningLowStart)} (index < 2).`
        : `Prefer hours with index < 2, often early morning and late evening.`;

    return [
      `Current pollen around ${now}/5. Peak near ${hourLabel(maxH)} at ${maxV.toFixed(1)}/5.`,
      `Daylight average ≈ ${avg.toFixed(1)}/5 (from ${hourLabel(start)} to ${hourLabel(end)}). ${maxStreak >= 2 ? `High (4+) conditions last about ${maxStreak}h.` : `Limited high exposure expected.`}`,
      lower,
    ];
  }, [selected, weeklyPollen]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>

        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back-circle" size={36} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.title}>Pollen Details</Text>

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
          {weeklyPollen ? (
            <PollenLineChart data={weeklyPollen[selected]} width={width - 32} />
          ) : (
            <Text style={{ textAlign: "center", color: "#444" }}>Loading chart…</Text>
          )}
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.blockTitle}>Today’s Overview</Text>
          {summary.map((s, i) => (
            <Text key={i} style={styles.p}>{s}</Text>
          ))}
          <Text style={styles.foot}>Source: Open-Meteo • Axis: X=hours (00→24), Y=Pollen (0–5)</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  container: { flex: 1, backgroundColor: "#7DAAA5" },
  backButton: { position: "absolute", top: 16, left: 16, zIndex: 10 },
  title: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 20,
    textAlign: "center",
    marginTop: 60,
    marginBottom: 8,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  dayChip: {
    backgroundColor: "rgba(255,255,255,0.25)",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 24,
    minWidth: 42,
    alignItems: "center",
  },
  dayChipActive: { backgroundColor: "#fff" },
  dayChipText: { color: "#eaf5f3", fontWeight: "600" },
  dayChipTextActive: { color: "#2b8a7e" },
  chartCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  detailsCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
  },
  blockTitle: { fontWeight: "700", marginBottom: 8, color: "#2b2b2b" },
  p: { color: "#444", marginBottom: 6, lineHeight: 20 },
  foot: { color: "#777", marginTop: 6, fontSize: 12 },
});