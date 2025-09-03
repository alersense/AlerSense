import React, { useEffect, useState } from "react";
import { Platform, StyleSheet } from "react-native";
import { Image } from "expo-image";

import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { HelloWave } from "@/components/HelloWave";

import { useAuth } from "../../hooks/useAuth";
import { useCoordsFromCity } from "../../hooks/useCoordsFromCity";
// Eğer kendi göstergelerini eklemek istersen bunları aç:
// import { UVIndexBar, PollenIndexBar } from "../../components/Indicators";
// import RoundMeter from "../../components/RoundMeter";
// import { API_URL } from "../../services/client";

export default function HomeScreen() {
  const { user } = useAuth();
  const city = user?.city ?? undefined;

  // city -> coords (geocoding)
  const { coords, loading, error } = useCoordsFromCity(city);

  // gösterge state’leri (şimdilik placeholder)
  const [uv, setUv] = useState(6.4);
  const [aqi, setAqi] = useState(82);
  const [pollen, setPollen] = useState(3.2);

  // coords geldiğinde veriyi bağla (hazır olunca kendi endpoint’inle değiştir)
  useEffect(() => {
    (async () => {
      if (!coords) return;
      console.log("Geocoded:", coords);
    })();
  }, [coords?.lat, coords?.lon]);

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: "#A1CEDC", dark: "#1D3D47" }}
      headerImage={
        <Image
          source={require("@/assets/images/partial-react-logo.png")}
          style={styles.reactLogo}
        />
      }
    >
      {/* Başlık */}
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">
          {city ? `Welcome! (${city})` : "Welcome!"}
        </ThemedText>
        <HelloWave />
      </ThemedView>

      {/* Geocoding durumu */}
      {loading && (
        <ThemedView style={styles.stepContainer}>
          <ThemedText>Şehir konumu alınıyor…</ThemedText>
        </ThemedView>
      )}
      {!!error && (
        <ThemedView style={styles.stepContainer}>
          <ThemedText type="defaultSemiBold" style={{ color: "#ffebee" }}>
            Konum bulunamadı: {error}
          </ThemedText>
        </ThemedView>
      )}
      {!!coords && (
        <ThemedView style={styles.stepContainer}>
          <ThemedText type="subtitle">Konum</ThemedText>
          <ThemedText>
            {coords.resolvedName
              ? `${coords.resolvedName} • `
              : ""}
            {coords.lat.toFixed(2)}, {coords.lon.toFixed(2)}
          </ThemedText>
        </ThemedView>
      )}

      {/* İstersen mevcut starter metinlerini bırakabilir veya göstergelerle değiştirebilirsin */}
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Çevresel Göstergeler</ThemedText>
        <ThemedText>
          UV (örn.): {uv} | AQI: {aqi} | Pollen: {pollen}
        </ThemedText>

        {/* Kendi görsel göstergelerini kullanmak istersen: 
        <ThemedView style={{ marginTop: 8 }}>
          <UVIndexBar value={uv} />
        </ThemedView>
        <ThemedView style={{ marginTop: 8 }}>
          <RoundMeter value={aqi} />
        </ThemedView>
        <ThemedView style={{ marginTop: 8 }}>
          <PollenIndexBar value={pollen} />
        </ThemedView>
        */}
      </ThemedView>

      {/* Starter metni (opsiyonel, kaldırabilirsin) */}
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Step 1: Try it</ThemedText>
        <ThemedText>
          Edit <ThemedText type="defaultSemiBold">app/(tabs)/index.tsx</ThemedText> to see
          changes. Press{" "}
          <ThemedText type="defaultSemiBold">
            {Platform.select({ ios: "cmd + d", android: "cmd + m", web: "F12" })}
          </ThemedText>{" "}
          to open developer tools.
        </ThemedText>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepContainer: { gap: 8, marginBottom: 8 },
  reactLogo: { height: 178, width: 290, bottom: 0, left: 0, position: "absolute" },
});
