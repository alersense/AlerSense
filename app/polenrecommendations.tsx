// app/pollenrecommendations.tsx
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

const POLLEN_RECS: Record<
  "none" | "low" | "moderate" | "high" | "veryHigh",
  RecPack
> = {
  none: {
    title: "None / Very Low",
    range: "0",
    bullets: [
      "Outdoor activities are fine; pollen is negligible.",
      "Ventilate your home freely if outdoor air is otherwise clean.",
      "Continue routine meds as prescribed; no special precautions needed.",
      "Sunglasses are optional but can improve comfort in wind.",
      "Check forecasts if seasonal allergies typically flare for you.",
    ],
  },
  low: {
    title: "Low",
    range: "1",
    bullets: [
      "Most people can be outside without symptoms.",
      "If you’re sensitive, wear sunglasses and avoid rubbing your eyes.",
      "After outdoor time, wash hands/face to remove pollen.",
      "Consider changing shirts when you return indoors.",
      "Keep windows cracked only during cleaner hours; otherwise use AC on recirculate.",
    ],
  },
  moderate: {
    title: "Moderate",
    range: "2–3",
    bullets: [
      "Limit time outdoors during peak hours (often mid-morning).",
      "Keep windows closed; use AC or a HEPA purifier if available.",
      "Shower and change clothes after being outside to reduce indoor carry-in.",
      "Wear a brimmed hat and sunglasses; consider a mask on windy days.",
      "Use doctor-recommended antihistamines or nasal sprays if symptoms start.",
    ],
  },
  high: {
    title: "High",
    range: "4",
    bullets: [
      "Minimize outdoor exposure; postpone lawn mowing or gardening.",
      "Keep car and home windows closed; run cabin/home filters.",
      "Mask (P2/N95) and wraparound sunglasses help on essential trips.",
      "Rinse nasal passages with saline after returning indoors.",
      "Avoid drying laundry outside (pollen sticks to fabrics).",
    ],
  },
  veryHigh: {
    title: "Very High",
    range: "5",
    bullets: [
      "Stay indoors as much as possible; choose filtered indoor spaces.",
      "Use HEPA filtration continuously in living/sleeping areas.",
      "If you must go out, wear a well-fitting mask and eyewear; keep trips brief.",
      "Follow your allergy action plan; seek medical advice if symptoms escalate.",
      "Schedule outdoor chores for a different day or after heavy rain.",
    ],
  },
};

function pollenLevelKey(v: number): keyof typeof POLLEN_RECS {
  if (v < 1) return "none";
  if (v < 2) return "low";
  if (v < 4) return "moderate";
  if (v < 5) return "high";
  return "veryHigh";
}

export default function PollenRecommendationsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const pollenNow = useMemo(() => {
    const raw = Array.isArray(params.pollen) ? params.pollen[0] : params.pollen;
    const num = parseFloat(String(raw ?? ""));
    return Number.isFinite(num) ? num : 0; // default 0
  }, [params.pollen]);

  const key = pollenLevelKey(pollenNow);
  const pack = POLLEN_RECS[key];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* 🔙 Geri butonu */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <View style={styles.backCircle}>
            <Ionicons name="arrow-back" size={22} color="#2b8a7e" />
          </View>
        </TouchableOpacity>

        <Text style={styles.title}>Pollen Recommendations</Text>

        <View style={styles.headerCard}>
          <Text style={styles.headerLine}>
            Current Pollen{" "}
            <Text style={styles.bold}>{pollenNow.toFixed(1)}/5</Text> —{" "}
            <Text style={styles.bold}>{pack.title}</Text> ({pack.range})
          </Text>
          <Text style={styles.subtle}>
            Advice adapts automatically as pollen levels change.
          </Text>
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

        <Text style={styles.disclaimer}>
          This content is educational and not medical advice.
        </Text>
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
  container: { flex: 1, backgroundColor: "#7DAAA5" },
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
  cardTitle: {
    fontWeight: "700",
    marginBottom: 10,
    color: "#2b2b2b",
    fontSize: 16,
  },
  bulletRow: { flexDirection: "row", marginBottom: 8, alignItems: "flex-start" },
  bulletDot: { width: 18, color: "#2b8a7e", fontSize: 16, lineHeight: 20 },
  bulletText: { flex: 1, color: "#333", lineHeight: 20 },
  disclaimer: {
    color: "#eaf5f3",
    textAlign: "center",
    marginTop: 10,
    fontSize: 12,
  },
});
