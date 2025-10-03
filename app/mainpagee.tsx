// frontend/mainpagee.tsx
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PollenIndexBar, UVIndexBar } from "../components/Indicators";
import RoundMeter from "../components/RoundMeter";

// Eğer globalde export ediyorsan buradan al:
import { API_URL } from "../services/client"; // yoksa kendi yoluna göre düzelt

type IndicesResp = {
  uv: number;      // 0..11+
  aqi: number;     // 0..500
  pollen: number;  // 0..5
};

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ name?: string; lat?: string; lon?: string }>();

  // route paramlarından gelen değerleri parse et
  const userName = params?.name || "User";
  const { lat, lon } = useMemo(() => {
    const latNum = params?.lat ? Number(params.lat) : NaN;
    const lonNum = params?.lon ? Number(params.lon) : NaN;
    return {
      lat: Number.isFinite(latNum) ? latNum : undefined,
      lon: Number.isFinite(lonNum) ? lonNum : undefined,
    };
  }, [params?.lat, params?.lon]);

  const [uv, setUv] = useState<number | null>(null);
  const [aqi, setAqi] = useState<number | null>(null);
  const [pollen, setPollen] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    // lat/lon geldiyse verileri çek
    if (lat == null || lon == null) return;
    const ac = new AbortController();

    async function fetchIndices() {
      try {
        setLoading(true);

        // Backend endpoint’ini kendi yapına göre ayarla:
        // Örn 1 (tek endpoint): GET /indices?lat=&lon=
        // Örn 2 (ayrı ayrı): /weather, /uv, /pollen ...
        const res = await fetch(`${API_URL}/indices?lat=${lat}&lon=${lon}`, {
          method: "GET",
          signal: ac.signal,
        });

        // Eğer sen loglarında “Open-Meteo sample”/“UV & Pollen sample” diyorsa
        // backend zaten tek endpointten dönüyor olabilir. Gerekirse burayı uyarlarsın.
        const data: Partial<IndicesResp> = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data as any)?.error || `HTTP ${res.status}`);

        // null/undefined gelirse UI kırılmasın diye sayılara coerce et
        setUv(Number.isFinite(Number(data.uv)) ? Number(data.uv) : 0);
        setAqi(Number.isFinite(Number(data.aqi)) ? Number(data.aqi) : 0);
        setPollen(Number.isFinite(Number(data.pollen)) ? Number(data.pollen) : 0);
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          Alert.alert("Data fetch failed", err?.message ?? "Unknown error");
        }
      } finally {
        setLoading(false);
      }
    }

    fetchIndices();
    return () => ac.abort();
  }, [lat, lon]);

  // Yükleniyorsa veya değerler henüz gelmediyse küçük bir loader göster
  const showSkeleton = loading || uv === null || aqi === null || pollen === null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 60 }}>
      <Text style={styles.welcomeText}>Welcome back, {userName}!</Text>

      <IndexCard
        title="UV Index"
        onRecommendationsPress={() =>
          router.push({
            pathname: "/uvindexrecommendations",
            params: { uv: uv?.toString() },
          })
        }
        onDetailsPress={() => router.push("/uvindexdetails")}
      >
        {showSkeleton ? <Loader /> : <UVIndexBar value={uv!} />}
      </IndexCard>

      <IndexCard
        title="Air Quality Index"
        onRecommendationsPress={() =>
          router.push({
            pathname: "/airqualityrecommendations",
            params: { aqi: aqi?.toString() },
          })
        }
        onDetailsPress={() => router.push("/airqualitydetails")}
      >
        {showSkeleton ? <Loader /> : <RoundMeter value={aqi!} />}
      </IndexCard>

      <IndexCard
        title="Pollen Index"
        onRecommendationsPress={() =>
          router.push({
            pathname: "/polenrecommendations",
            params: { pollen: pollen?.toString() }, // buradan sayfaya gönderiyoruz
          })
        }
        onDetailsPress={() => router.push("/polendetails")}
      >
        {showSkeleton ? <Loader /> : <PollenIndexBar value={pollen!} />}
      </IndexCard>

    
      <TouchableOpacity style={styles.dailyReportButton} onPress={() => router.push("/dailyreports")}>
        <Text style={styles.dailyReportText}>See the daily report</Text>
      </TouchableOpacity>
    <TouchableOpacity
      style={[styles.dailyReportButton, { backgroundColor: "#6C9A8B", marginTop: 10 }]}
      onPress={() => router.push("/mainscreen")}
    >
      <Text style={styles.dailyReportText}>Go to Allergy Chatbot</Text>
    </TouchableOpacity>
          <View style={styles.bottomBar}>
      <TouchableOpacity onPress={() => router.push("/settingnewmake")}>
        <Ionicons name="person-circle" size={46} color="white" />
      </TouchableOpacity>
    </View>

      </ScrollView>
  );
}

/* ----------------- Küçük Loader ----------------- */
function Loader() {
  return (
    <View style={{ paddingVertical: 8, alignItems: "center" }}>
      <ActivityIndicator />
    </View>
  );
}

/* ----------------- IndexCard ----------------- */
type IndexCardProps = {
  title: string;
  children: React.ReactNode;
  onRecommendationsPress: () => void;
  onDetailsPress: () => void;
};

function IndexCard({ title, children, onRecommendationsPress, onDetailsPress }: IndexCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={{ marginBottom: 12 }}>{children}</View>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.subButton} onPress={onRecommendationsPress}>
          <Text style={styles.subButtonText}>Recommendations</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.subButton} onPress={onDetailsPress}>
          <Text style={styles.subButtonText}>Details</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ----------------- Styles ----------------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#7DAAA5",
    paddingHorizontal: 16,
  },
  welcomeText: {
    fontSize: 22,
    color: "white",
    textAlign: "center",
    marginVertical: 16,
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#F2F2F2",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 12,
    fontWeight: "600",
    color: "#000",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  subButton: {
    backgroundColor: "#E4F0EF",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  subButtonText: {
    color: "#00796B",
    fontWeight: "500",
  },
  dailyReportButton: {
    backgroundColor: "#448f88",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  dailyReportText: {
    color: "white",
    fontWeight: "bold",
  },
  bottomBar: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: "center",
  },
});