// app/airqualityrecommendations.tsx
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RecPack = {
  title: string;
  range: string;
  bullets: string[];
};

const AQI_RECS: Record<
  "good" | "moderate" | "usg" | "unhealthy" | "veryUnhealthy" | "hazardous",
  RecPack
> = {
  good: {
    title: "Good",
    range: "0–50",
    bullets: [
      "Outdoor activities are safe for most people.",
      "Briefly ventilate your home; fresh air exchange is fine.",
      "Great time for exercise, commuting, and errands.",
      "Sensitive groups may continue routine medications as prescribed.",
      "Keep an eye on forecast changes if wind shifts or fires are nearby.",
    ],
  },
  moderate: {
    title: "Moderate",
    range: "51–100",
    bullets: [
      "Most healthy people can continue normal outdoor activities.",
      "If you notice irritation or breathing discomfort, reduce intensity or shorten duration.",
      "Sensitive groups (asthma, COPD, heart disease) should pace activities and take breaks.",
      "Ventilate briefly during cleaner hours (early morning or late evening).",
      "Prefer routes away from heavy traffic and industrial plumes.",
    ],
  },
  usg: {
    title: "Unhealthy for Sensitive Groups",
    range: "101–150",
    bullets: [
      "Sensitive groups should reduce prolonged or heavy exertion outdoors; consider moving activities indoors.",
      "Close windows; use a HEPA air purifier or run AC on recirculate.",
      "Consider a well-fitting N95/P2 mask outdoors during peak periods.",
      "Keep rescue inhalers and necessary medications accessible.",
      "Choose cleaner windows for errands (often early morning or after wind/precipitation).",
    ],
  },
  unhealthy: {
    title: "Unhealthy",
    range: "151–200",
    bullets: [
      "Everyone should reduce outdoor exertion; move workouts indoors if possible.",
      "Keep doors/windows closed; run a HEPA purifier continuously in main rooms.",
      "Wear a properly fitting N95/P2 mask for essential time outdoors.",
      "Avoid adding indoor pollution (smoking, candles, frying without ventilation).",
      "Monitor symptoms (cough, wheeze, chest tightness) and rest as needed.",
    ],
  },
  veryUnhealthy: {
    title: "Very Unhealthy",
    range: "201–300",
    bullets: [
      "Stay indoors as much as possible; cancel or reschedule outdoor events.",
      "Create a clean-air room (door closed, HEPA purifier running).",
      "Use an N95/P2 or better respirator for essential trips only.",
      "Avoid indoor particle sources (vacuuming without HEPA, grilling, candles).",
      "Check on children, older adults, and those with heart/lung disease.",
    ],
  },
  hazardous: {
    title: "Hazardous",
    range: "301–500",
    bullets: [
      "Remain indoors; relocate to a cleaner location if available.",
      "Run HEPA purifiers continuously; seal drafts and set HVAC to recirculate.",
      "Use a high-quality respirator (N95/P2 or better) only for urgent outdoor tasks.",
      "Avoid physical exertion; hydrate and seek medical help if symptoms occur.",
      "Follow local public health alerts and postpone outdoor work/school.",
    ],
  },
};

function aqiLevelKey(v: number): keyof typeof AQI_RECS {
  if (v <= 50) return "good";
  if (v <= 100) return "moderate";
  if (v <= 150) return "usg";
  if (v <= 200) return "unhealthy";
  if (v <= 300) return "veryUnhealthy";
  return "hazardous";
}

export default function AirQualityRecommendationsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const aqiNow = useMemo(() => {
    const raw = Array.isArray(params.aqi) ? params.aqi[0] : params.aqi;
    const num = parseFloat(String(raw ?? ""));
    return Number.isFinite(num) ? num : 82; // default
  }, [params.aqi]);

  const key = aqiLevelKey(aqiNow);
  const pack = AQI_RECS[key];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* 🔙 Geri butonu (şık beyaz yuvarlak) */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <View style={styles.backCircle}>
            <Ionicons name="arrow-back" size={22} color="#2b8a7e" />
          </View>
        </TouchableOpacity>

        <Text style={styles.title}>Air Quality Recommendations</Text>

        <View style={styles.headerCard}>
          <Text style={styles.headerLine}>
            Current AQI <Text style={styles.bold}>{Math.round(aqiNow)}</Text> —{" "}
            <Text style={styles.bold}>{pack.title}</Text> ({pack.range})
          </Text>
          <Text style={styles.subtle}>Advice adapts automatically as AQI changes.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {pack.title} ({pack.range})
          </Text>
          {pack.bullets.map((b, i) => (
            <View key={i} style={styles.bulletRow}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{b}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.disclaimer}>This content is educational and not medical advice.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  container: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  backButton: {
    position: "absolute",
    top: 16,
    left: 16,
    zIndex: 10,
  },
  backCircle: {
    backgroundColor: "#fff",
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  title: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 20,
    textAlign: "center",
    marginTop: 60,
    marginBottom: 8,
  },
  headerCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 14,
  },
  headerLine: { color: "#2b2b2b", fontSize: 16 },
  bold: { fontWeight: "700" },
  subtle: { color: "#6f6f6f", fontSize: 12, marginTop: 4 },
  card: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
  },
  cardTitle: { fontWeight: "700", marginBottom: 10, color: "#2b2b2b", fontSize: 16 },
  bulletRow: { flexDirection: "row", marginBottom: 8, alignItems: "flex-start" },
  bulletDot: { width: 18, color: "#2b8a7e", fontSize: 16, lineHeight: 20 },
  bulletText: { flex: 1, color: "#333", lineHeight: 20 },
  disclaimer: { color: "#eaf5f3", textAlign: "center", marginTop: 10, fontSize: 12 },
});
