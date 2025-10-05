// app/dailyreports.tsx
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

 
const BASE_FORECAST = "https://api.open-meteo.com/v1/forecast";        // hava + uv 
const BASE_AIR      = "https://air-quality-api.open-meteo.com/v1/air-quality"; // AQI + pollen
const TZ = "Europe/Istanbul";

function getUvUrl(lat: number, lon: number) {
  return `${BASE_FORECAST}?latitude=${lat}&longitude=${lon}&hourly=uv_index,uv_index_clear_sky&timezone=${encodeURIComponent(TZ)}`;
}

function getAqiUrl(lat: number, lon: number) {
  return `${BASE_AIR}?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi&timezone=${encodeURIComponent(TZ)}`;
}

function getPollenUrl(lat: number, lon: number) {
  return `${BASE_AIR}?latitude=${lat}&longitude=${lon}&hourly=grass_pollen,alder_pollen,birch_pollen,mugwort_pollen,olive_pollen,ragweed_pollen&timezone=${encodeURIComponent(TZ)}`;
}

/* ─────────────── Types ─────────────── */
type HourlyResp = number[];

/* ─────────────── Helpers ─────────────── */
const mean = (arr: number[]) =>
  arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : NaN;

function uvLabel(v: number) {
  if (v < 3) return "Low";
  if (v < 6) return "Moderate";
  if (v < 8) return "High";
  if (v < 11) return "Very High";
  return "Extreme";
}
function aqiLabel(a: number) {
  if (a <= 50) return "Good";
  if (a <= 100) return "Moderate";
  if (a <= 150) return "Unhealthy (Sensitive)";
  if (a <= 200) return "Unhealthy";
  if (a <= 300) return "Very Unhealthy";
  return "Hazardous";
}
function pollenLabel(p: number) {
  if (p < 1) return "Low";
  if (p < 2) return "Moderate";
  if (p < 3) return "High";
  if (p < 4) return "Very High";
  return "Extreme";
}

/* ─────────────── Main Screen ─────────────── */
export default function DailyReportsScreen() {
  const router = useRouter(); 
  const [loading, setLoading] = useState(true);
  const [uvHourly, setUvHourly] = useState<HourlyResp>([]);
  const [aqiHourly, setAqiHourly] = useState<HourlyResp>([]);
  const [pollenHourly, setPollenHourly] = useState<HourlyResp>([]);

  const params = useLocalSearchParams<{
    name?: string;
    lat?: string;
    lon?: string;
    email?: string;
  }>();

  const userName = params?.name || "User";
  const userEmail = params?.email;
  const lat = params?.lat ? Number(params.lat) : NaN;
  const lon = params?.lon ? Number(params.lon) : NaN;
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
  
        console.log("🧭 Route params:", { userName, userEmail, lat, lon });
  
        if (isNaN(lat) || isNaN(lon)) {
          console.warn("there is no location");
        }
  
        const finalLat = isNaN(lat) ? 0 : lat;
        const finalLon = isNaN(lon) ? 0 : lon;
  
  
        const TZ = "Europe/Istanbul";
        const uvUrl = `${BASE_FORECAST}?latitude=${finalLat}&longitude=${finalLon}&hourly=uv_index,uv_index_clear_sky&timezone=${encodeURIComponent(TZ)}`;
        const aqiUrl = `${BASE_AIR}?latitude=${finalLat}&longitude=${finalLon}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi&timezone=${encodeURIComponent(TZ)}`;
        const pollenUrl = `${BASE_AIR}?latitude=${finalLat}&longitude=${finalLon}&hourly=grass_pollen,alder_pollen,birch_pollen,mugwort_pollen,olive_pollen,ragweed_pollen&timezone=${encodeURIComponent(TZ)}`;
  
  
        const [uvRes, aqiRes, polRes] = await Promise.all([
          fetch(uvUrl),
          fetch(aqiUrl),
          fetch(pollenUrl),
        ]);
  
        if (!uvRes.ok || !aqiRes.ok || !polRes.ok) {
          throw new Error(`API request failed: uv=${uvRes.status}, aqi=${aqiRes.status}, pollen=${polRes.status}`);
        }
  
        const [uvJ, aqiJ, polJ] = await Promise.all([
          uvRes.json(),
          aqiRes.json(),
          polRes.json(),
        ]);
  
        const uvData = uvJ?.hourly?.uv_index || [];
        const aqiData = aqiJ?.hourly?.european_aqi || [];
        const polData = polJ?.hourly?.grass_pollen || [];
  
        setUvHourly(uvData.slice(0, 24));
        setAqiHourly(aqiData.slice(0, 24));
        setPollenHourly(polData.slice(0, 24));
      } catch (err: any) {
        console.error("❌ Fetch failed:", err);
        Alert.alert("Fetch failed", err?.message ?? "Unknown error");
      } finally {
        console.log("✅ Fetch sequence finished.");
        setLoading(false);
      }
    })();
  }, []);
  
  
  const avgUV = useMemo(() => mean(uvHourly), [uvHourly]);
  const avgAQI = useMemo(() => mean(aqiHourly), [aqiHourly]);
  const avgPollen = useMemo(() => mean(pollenHourly), [pollenHourly]);

  const uvLevel = uvLabel(avgUV);
  const aqiLevel = aqiLabel(avgAQI);
  const pollenLevel = pollenLabel(avgPollen);

  const uvText = uvMessage(uvLevel);
  const aqiText = aqiMessage(aqiLevel);
  const pollenText = pollenMessage(pollenLevel);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back-circle" size={36} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.header}>Today’s Environmental Overview</Text>

        {loading ? (
          <ActivityIndicator size="large" color="#fff" style={{ marginTop: 30 }} />
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>☀️ UV Index — {uvLevel}</Text>
              <Text style={styles.valueText}>
                Daily Average: {avgUV.toFixed(1)} / 11
              </Text>
              <Text style={styles.desc}>{uvText}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>🌫 Air Quality — {aqiLevel}</Text>
              <Text style={styles.valueText}>
                Daily Average: {avgAQI.toFixed(0)} / 500
              </Text>
              <Text style={styles.desc}>{aqiText}</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>🌾 Pollen Level — {pollenLevel}</Text>
              <Text style={styles.valueText}>
                Daily Average: {avgPollen.toFixed(1)} / 5
              </Text>
              <Text style={styles.desc}>{pollenText}</Text>
            </View>

            <Text style={styles.footer}>
              All data reflect today’s average environmental conditions.  
              Source: Open-Meteo API
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ─────────────── Messages ─────────────── */
function uvMessage(level: string) {
  switch (level) {
    case "Low":
      return "UV exposure is low today. Perfect for spending time outside safely, though sunglasses are still recommended for eye comfort.";
    case "Moderate":
      return "Moderate UV levels — sunscreen (SPF 30+) and shade during midday hours (11 AM – 3 PM) are advised.";
    case "High":
      return "High UV radiation today. Apply SPF 50+, wear a hat and sunglasses, and avoid direct sunlight around noon.";
    case "Very High":
      return "Very high UV risk. Limit outdoor time between 10 AM and 4 PM and use strong UV protection.";
    default:
      return "Extreme UV intensity — unprotected exposure may cause burns within minutes. Stay indoors or in full shade.";
  }
}

function aqiMessage(level: string) {
  switch (level) {
    case "Good":
      return "Air quality is excellent — clear skies and easy breathing for everyone. Perfect for exercise and outdoor activities.";
    case "Moderate":
      return "Air quality is fair. Sensitive individuals may notice mild irritation during outdoor activities.";
    case "Unhealthy (Sensitive)":
      return "Air is slightly polluted. People with asthma or allergies should minimize time outside.";
    case "Unhealthy":
      return "Unhealthy air today. Consider staying indoors and keeping windows closed during the afternoon.";
    case "Very Unhealthy":
      return "Very poor air quality — even healthy individuals may feel discomfort. Use masks if necessary.";
    default:
      return "Hazardous air conditions. Avoid outdoor exposure and use air purifiers indoors if possible.";
  }
}

function pollenMessage(level: string) {
  switch (level) {
    case "Low":
      return "Pollen levels are low. Ideal day for outdoor plans with little risk of allergic reactions.";
    case "Moderate":
      return "Moderate pollen levels may cause mild discomfort for allergy-prone individuals. Keep windows closed and shower after being outdoors.";
    case "High":
      return "High pollen concentration. Sensitive individuals should avoid long exposure and use antihistamines if prescribed.";
    case "Very High":
      return "Very high pollen day — strong reactions likely for those with allergies. Limit time outside and consider air filtration.";
    default:
      return "Extreme pollen count — severe allergy risk. Stay indoors and avoid outdoor activities whenever possible.";
  }
}

/* ─────────────── Styles ─────────────── */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#7DAAA5" },
  back: { position: "absolute", top: 16, left: 16, zIndex: 10 },
  header: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 60,
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: { fontWeight: "700", fontSize: 18, color: "#2b2b2b", marginBottom: 4 },
  valueText: { fontSize: 14, color: "#555", marginBottom: 8 },
  desc: { color: "#333", lineHeight: 20 },
  footer: {
    textAlign: "center",
    color: "#f3f3f3",
    marginTop: 16,
    fontSize: 13,
    paddingHorizontal: 16,
  },
});
