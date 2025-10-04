// app/uvindexrecommendations.tsx
import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RecPack = {
  title: string;
  range: string;
  bullets: string[];
};

const UV_RECS: Record<
  "low" | "moderate" | "high" | "veryHigh" | "extreme",
  RecPack
> = {
  low: {
    title: "Low",
    range: "0–2",
    bullets: [
      "Sun protection is optional; sunglasses are still a good idea.",
      "Safe to be outdoors for extended periods.",
      "Great time for walks and errands without heavy protection.",
      "If you burn very easily, apply SPF 30+ on exposed areas.",
      "Keep infants shaded but no special restrictions.",
    ],
  },
  moderate: {
    title: "Moderate",
    range: "3–5",
    bullets: [
      "Use SPF 30+ and reapply every 2 hours if you’re outside.",
      "Prefer shade around late morning to early afternoon.",
      "Wear a hat and UV-blocking sunglasses.",
      "Plan longer workouts for early morning or late afternoon.",
      "Babies and fair-skinned people should limit direct sun.",
    ],
  },
  high: {
    title: "High",
    range: "6–7",
    bullets: [
      "Apply SPF 50+ generously; cover shoulders, neck, and ears.",
      "Limit direct sun between ~11:00–16:00; seek shade regularly.",
      "Long-sleeved, light-colored clothing reduces exposure.",
      "Outdoor sports: take more frequent shade/water breaks.",
      "Extra caution for children and people on photosensitizing meds.",
    ],
  },
  veryHigh: {
    title: "Very High",
    range: "8–10",
    bullets: [
      "Avoid the sun at midday if possible; stay indoors or in deep shade.",
      "Use SPF 50+, wide-brim hat, and wraparound sunglasses.",
      "Cover arms and legs; UV-protective fabric is ideal.",
      "Reflective environments (water, sand, snow) dramatically increase risk.",
      "Unprotected skin can burn in minutes—set reminders to reapply.",
    ],
  },
  extreme: {
    title: "Extreme",
    range: "11+",
    bullets: [
      "Postpone outdoor activities; stay inside during peak hours.",
      "Full protection required: SPF 50+, hat, sunglasses, long clothing.",
      "Keep infants and sensitive groups strictly out of direct sun.",
      "If you must go out, keep it brief and stick to shade only.",
      "Watch for heat stress; hydrate and cool down frequently.",
    ],
  },
};

function uvLevelKey(v: number): keyof typeof UV_RECS {
  if (v < 3) return "low";
  if (v < 6) return "moderate";
  if (v < 8) return "high";
  if (v < 11) return "veryHigh";
  return "extreme";
}

export default function UVIndexRecommendationsScreen() {
  const params = useLocalSearchParams();
  const uvNow = useMemo(() => {
    const raw = Array.isArray(params.uv) ? params.uv[0] : params.uv;
    const num = parseFloat(String(raw ?? ""));
    return Number.isFinite(num) ? num : 6.0; // default
  }, [params.uv]);

  const key = uvLevelKey(uvNow);
  const pack = UV_RECS[key];

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
      ]}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Text style={styles.title}>UV Recommendations</Text>

        {/* Header Info */}
        <View style={styles.headerCard}>
          <Text style={styles.headerLine}>
            Current UV <Text style={styles.bold}>{uvNow.toFixed(1)}</Text> —{" "}
            <Text style={styles.bold}>{pack.title}</Text> ({pack.range})
          </Text>
          <Text style={styles.subtle}>
            Advice adapts automatically as UV changes.
          </Text>
        </View>

        {/* Recommendations Card */}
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
  scroll: { flex: 1, backgroundColor: "#7DAAA5" },
  container: { flex: 1 },
  title: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 20,
    textAlign: "center",
    marginTop: 12,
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
  bulletRow: {
    flexDirection: "row",
    marginBottom: 8,
    alignItems: "flex-start",
  },
  bulletDot: { width: 18, color: "#2b8a7e", fontSize: 16, lineHeight: 20 },
  bulletText: { flex: 1, color: "#333", lineHeight: 20 },
  disclaimer: {
    color: "#eaf5f3",
    textAlign: "center",
    marginTop: 10,
    fontSize: 12,
  },
});
