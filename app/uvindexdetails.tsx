// app/uvindexdetails.tsx
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";

import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

/* ───────────────────── Types ───────────────────── */
type DayKey = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
const DAY_KEYS: DayKey[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/* ───────────────────── Helpers ───────────────────── */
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

/* ───────────────────── UV Simulation ───────────────────── */
function gaussian(x: number, mu: number, sigma: number) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

function cloudPatternForDay(dayIdx: number) {
  return (h: number) => {
    const m1 = 9 + (dayIdx % 2 ? 0.3 : -0.2);
    const m2 = 13.2 + ((dayIdx + 1) % 3) * 0.4;
    const m3 = 17 + (dayIdx % 3 ? -0.2 : 0.5);
    const a1 = 0.25 + (dayIdx % 2) * 0.1;
    const a2 = 0.35 - (dayIdx % 3) * 0.1;
    const a3 = 0.2 + ((dayIdx + 2) % 3) * 0.08;
    return clamp(
      a1 * gaussian(h, m1, 1.4) +
        a2 * gaussian(h, m2, 2.0) +
        a3 * gaussian(h, m3, 1.6),
      0,
      1
    );
  };
}

function simulateDayUV(params: {
  sunrise: number;
  sunset: number;
  peak: number;
  cloudFn: (h: number) => number;
  reflect: number;
  seed: number;
}) {
  const { sunrise, sunset, peak, cloudFn, reflect, seed } = params;
  const noise = mulberry32(seed);
  const arr: number[] = [];
  const expo = 1.15;

  for (let h = 0; h <= 24; h++) {
    let v = 0;
    if (h >= sunrise && h <= sunset) {
      const t = (h - sunrise) / (sunset - sunrise);
      const solar = Math.sin(Math.PI * t);
      const cloud = clamp(cloudFn(h), 0, 1);
      const atten = 1 - 0.7 * cloud;
      const refl = 1 + reflect * Math.pow(solar, 1.8);
      v = peak * Math.pow(Math.max(0, solar), expo) * atten * refl;
      v += (noise() - 0.5) * 0.15;
    }
    arr.push(clamp(v, 0, 11));
  }
  return arr;
}

/* ───────────────────── Weekly Simulation ───────────────────── */
function makeWeeklyUV(): Record<DayKey, number[]> {
  const baseSunrise = 6.1;
  const baseSunset = 19.1;
  const out: Record<DayKey, number[]> = {} as any;

  DAY_KEYS.forEach((d, idx) => {
    const rand = mulberry32(1234 + idx);
    const sunrise = baseSunrise + (rand() - 0.5) * 0.8;
    const sunset = baseSunset + (rand() - 0.5) * 0.8;
    const peak = 6 + (rand() - 0.5) * 4;
    const reflect = 0.05 + rand() * 0.2;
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
  { from: 0, to: 2, label: "Low", color: "#4CAF50" },
  { from: 2, to: 5, label: "Moderate", color: "#FFEB3B" },
  { from: 5, to: 7, label: "High", color: "#FFA726" },
  { from: 7, to: 10, label: "Very High", color: "#EF5350" },
  { from: 10, to: 11.1, label: "Extreme", color: "#8E24AA" },
] as const;

const Y_MAX = 11;
const TICKS_Y = Array.from({ length: 12 }, (_, i) => i);
const TICKS_X = [0, 6, 12, 18, 24];
const hourToLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

const uvLevelFor = (v: number) => {
  if (v < 2) return UV_BANDS[0];
  if (v < 5) return UV_BANDS[1];
  if (v < 7) return UV_BANDS[2];
  if (v < 10) return UV_BANDS[3];
  return UV_BANDS[4];
};

/* ───────────────────── Chart Component ───────────────────── */
type ChartProps = { data: number[]; width: number; height?: number };

function UVLineChart({ data, width, height = 220 }: ChartProps) {
  const PAD_L = 40,
    PAD_B = 22,
    PAD_T = 12,
    PAD_R = 10;
  const w = width - PAD_L - PAD_R;
  const h = height - PAD_T - PAD_B;
  const x = (hour: number) => PAD_L + (hour / 24) * w;
  const y = (val: number) => PAD_T + (1 - val / Y_MAX) * h;

  const path = useMemo(
    () => data.map((v, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(v)}`).join(" "),
    [data, width, height]
  );

  const { peakHour, peakVal } = useMemo(() => {
    let ph = 0,
      pv = -1;
    data.forEach((v, i) => {
      if (v > pv) {
        pv = v;
        ph = i;
      }
    });
    return { peakHour: ph, peakVal: pv };
  }, [data]);

  return (
    <Svg width={width} height={height}>
      {/* Background */}
      <Rect x={0} y={0} width={width} height={height} fill="#fff" rx={12} />

      {/* Bands */}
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

      {/* Y Grid */}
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

      {/* X Grid */}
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

      {/* Main Line */}
      <Path d={path} fill="none" stroke="#2b8a7e" strokeWidth={2.5} />

      {/* Peak marker */}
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
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<DayKey>("Mon");

  const summary = useMemo(() => {
    const arr = weeklyUV[selected];
    const now = arr[new Date().getHours()]?.toFixed(1) ?? "-";

    let maxV = -1,
      maxH = 0;
    arr.forEach((v, i) => {
      if (v > maxV) {
        maxV = v;
        maxH = i;
      }
    });

    const EPS = 0.05;
    let start = arr.findIndex((v) => v > EPS);
    if (start === -1) start = 0;
    let end = arr.length - 1;
    for (let i = arr.length - 1; i >= start; i--) {
      if (arr[i] > EPS) {
        end = i;
        break;
      }
    }

    const slice = arr.slice(start, end + 1);
    const avg = slice.length
      ? slice.reduce((s, v) => s + v, 0) / slice.length
      : 0;

    return [
      `Current UV around ${now}. Peak near ${hourToLabel(maxH)} at ${maxV.toFixed(
        1
      )}.`,
      `Daylight average ≈ ${avg.toFixed(1)}.`,
    ];
  }, [selected]);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
      ]}
    >
            {/* 🔙 Geri butonu (Settings ekranındakiyle aynı stil) */}
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <View style={styles.backIconWrapper}>
          <Ionicons name="arrow-back" size={24} color="#2b8a7e" />
        </View>
      </TouchableOpacity>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Text style={styles.title}>UV Details</Text>

        <View style={styles.weekRow}>
          {DAY_KEYS.map((d) => {
            const active = selected === d;
            return (
              <TouchableOpacity
                key={d}
                onPress={() => setSelected(d)}
                style={[styles.dayChip, active && styles.dayChipActive]}
              >
                <Text
                  style={[
                    styles.dayChipText,
                    active && styles.dayChipTextActive,
                  ]}
                >
                  {d}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.chartCard}>
          <UVLineChart data={weeklyUV[selected]} width={width - 32} />
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.blockTitle}>Today’s Overview</Text>
          {summary.map((s, i) => (
            <Text key={i} style={styles.p}>
              {s}
            </Text>
          ))}
          <Text style={styles.foot}>
            Source: demo generator • Axis: X=hours (00→24), Y=UV (0–11)
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ───────────────────── Styles ───────────────────── */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  scroll: { flex: 1, backgroundColor: "#7DAAA5" },
  title: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 20,
    textAlign: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  backButton: {
    position: "absolute",
    top: 40,
    left: 16,
    zIndex: 20,
  },
  backIconWrapper: {
    backgroundColor: "#fff",
    borderRadius: 30,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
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
