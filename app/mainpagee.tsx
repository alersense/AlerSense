import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PollenIndexBar, UVIndexBar } from "../components/Indicators";
import RoundMeter from "../components/RoundMeter";
import { API_URL } from "../services/client";

type IndicesResp = {
  uv: number;
  aqi: number;
  pollen: number;
};

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ name?: string; lat?: string; lon?: string; email?: string }>();

  const userName = params?.name || "User";
  const userEmail = params?.email;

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
    if (lat == null || lon == null) return;
    const ac = new AbortController();

    async function fetchIndices() {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/indices?lat=${lat}&lon=${lon}`, {
          method: "GET",
          signal: ac.signal,
        });
        
        const data: Partial<IndicesResp> = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((data as any)?.error || `HTTP ${res.status}`);

        setUv(Number.isFinite(Number(data.uv)) ? Number(data.uv) : 0);
        const european_aqi = Number((data.aqi) ? Number(data.aqi) : 0);
        setAqi(Number.isFinite(european_aqi) ? european_aqi : 0);
        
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

  const showSkeleton = loading || uv === null || aqi === null || pollen === null;

  return (
    <SafeAreaView style={styles.safeArea}>  
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Geri Butonu */}
        

        <Text style={styles.welcomeText}>Welcome back, {userName}!</Text>

        {/* UV Index */}
        <IndexCard
          title="UV Index"
          onRecommendationsPress={() =>
            router.push({ pathname: "/uvindexrecommendations", params: { uv: uv?.toString() } })
          }
          onDetailsPress={() => router.push("/uvindexdetails")}
        >
          {loading || uv === null ? <Loader /> : <UVIndexBar value={uv!} />}
        </IndexCard>

        {/* Air Quality */}
        <IndexCard
          title="Air Quality Index"
          onRecommendationsPress={() =>
            router.push({ pathname: "/airqualityrecommendations", params: { aqi: aqi?.toString() } })
          }
          onDetailsPress={() => router.push("/airqualitydetails")}
        >
          {showSkeleton ? <Loader /> : <RoundMeter value={aqi!} />}
        </IndexCard>

        {/* Pollen */}
        <IndexCard
          title="Pollen Index"
          onRecommendationsPress={() => {
            router.push({ pathname: "/polenrecommendations", params: { pollen: pollen?.toString() } });
          }}
          onDetailsPress={() => router.push("/polendetails")}
        >
          {showSkeleton ? <Loader /> : <PollenIndexBar value={pollen!} />}
        </IndexCard>

        {/* Daily Reports */}
        <TouchableOpacity style={styles.dailyReportButton} onPress={() =>
      router.push({
        pathname: "/dailyreports",
        params: { lat: String(lat), lon: String(lon), name: userName },
      })
    }
    >
          <Text style={styles.dailyReportText}>See the daily report</Text>
        </TouchableOpacity>

        {/* Allergy Chatbot */}
        <TouchableOpacity
          style={[styles.dailyReportButton, { backgroundColor: "#6C9A8B", marginTop: 10 }]}
          onPress={() => router.push({ pathname: "/mainscreen", params: { email: userEmail } })}
        >
          <Text style={styles.dailyReportText}>Go to Allergy Chatbot</Text>
        </TouchableOpacity>

        {/* Bottom bar */}
        <View style={styles.bottomBar}>
          <TouchableOpacity onPress={() => router.push("/settingnewmake")}>
            <Ionicons name="person-circle" size={46} color="white" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ----------------- Loader ----------------- */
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
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5", 
  },
  container: {
    flex: 1,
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
