// frontend/mainpagee.tsx
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PollenIndexBar, UVIndexBar } from "../components/Indicators";
import RoundMeter from "../components/RoundMeter";

export default function HomeScreen() {
  const router = useRouter();

  // TODO: Bu örnek değerleri API’den gelen state ile değiştir.
  const uv = 6.4;       // 0–11+ (bizim bar max 12'ye ölçekliyor)
  const aqi = 82;       // 0–500
  const pollen = 3.2;   // 0–5

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Hoş geldiniz */}
      <Text style={styles.welcomeText}>Welcome Back!</Text>

      {/* UV Index Kartı */}
      <IndexCard
        title="UV Index"
        onRecommendationsPress={() => router.push("/uvindexrecommendations")}
        onDetailsPress={() => router.push("/uvindexdetails")}
      >
        <UVIndexBar value={uv} />
      </IndexCard>

      {/* Air Quality Index Kartı */}
      <IndexCard
  title="Air Quality Index"
  onRecommendationsPress={() => router.push("/airqualityrecommendations")}
  onDetailsPress={() => router.push("/airqualitydetails")}
>
  <RoundMeter value={aqi} />  {/* aqi: 0..500 */}
</IndexCard>


      {/* Pollen Index Kartı */}
      <IndexCard
        title="Pollen Index"
        onRecommendationsPress={() => router.push("/polenrecommendations")}
        onDetailsPress={() => router.push("/polendetails")}
      >
        <PollenIndexBar value={pollen} />
      </IndexCard>

      {/* Günlük rapor butonu */}
      <TouchableOpacity style={styles.dailyReportButton} onPress={() => router.push("/dailyreports")}>
        <Text style={styles.dailyReportText}>See the daily report</Text>
      </TouchableOpacity>

      {/* Alt bar (profil simgesi) */}
      <View style={styles.bottomBar}>
        <Ionicons name="person-circle" size={36} color="white" />
      </View>
    </ScrollView>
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
  const renderChildren =
    typeof children === "string" || typeof children === "number"
      ? <Text>{children}</Text>
      : children;

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>

      {/* gösterge alanı */}
      <View style={{ marginBottom: 12 }}>
        {renderChildren}
      </View>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#7DAAA5',
    paddingHorizontal: 16,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 24,
  },
  logo: {
    width: 80,
    height: 80,
  },
  welcomeText: {
    fontSize: 22,
    color: 'white',
    textAlign: 'center',
    marginVertical: 16,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#F2F2F2',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    marginBottom: 12,
    fontWeight: '600',
    color: '#000',
  },
  cardImage: {
    width: '100%',
    height: 80,
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  subButton: {
    backgroundColor: '#E4F0EF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  subButtonText: {
    color: '#00796B',
    fontWeight: '500',
  },
  dailyReportButton: {
    backgroundColor: '#448f88',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  dailyReportText: {
    color: 'white',
    fontWeight: 'bold',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
