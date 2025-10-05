import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Platform, StyleSheet } from "react-native";

import { HelloWave } from "@/components/HelloWave";
import ParallaxScrollView from "@/components/ParallaxScrollView";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";

import { useAuth } from "../../hooks/useAuth";
import { useCoordsFromCity } from "../../hooks/useCoordsFromCity";


export default function HomeScreen() {
  const { user } = useAuth();
  const city = user?.city ?? undefined;

  // city -> coords (geocoding)
  const { coords, loading, error } = useCoordsFromCity(city);

  const [uv, setUv] = useState(6.4);
  const [aqi, setAqi] = useState(82);
  const [pollen, setPollen] = useState(3.2);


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

      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">
          {city ? `Welcome! (${city})` : "Welcome!"}
        </ThemedText>
        <HelloWave />
      </ThemedView>

      {loading && (
        <ThemedView style={styles.stepContainer}>
          <ThemedText>City Location is being fetched…</ThemedText>
        </ThemedView>
      )}
      {!!error && (
        <ThemedView style={styles.stepContainer}>
          <ThemedText type="defaultSemiBold" style={{ color: "#ffebee" }}>
            Couldn't Find the Location: {error}
          </ThemedText>
        </ThemedView>
      )}
      {!!coords && (
        <ThemedView style={styles.stepContainer}>
          <ThemedText type="subtitle">Location</ThemedText>
          <ThemedText>
            {coords.resolvedName
              ? `${coords.resolvedName} • `
              : ""}
            {coords.lat.toFixed(2)}, {coords.lon.toFixed(2)}
          </ThemedText>
        </ThemedView>
      )}


      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Environmental indicators</ThemedText>
        <ThemedText>
          UV (ex.): {uv} | AQI: {aqi} | Pollen: {pollen}
        </ThemedText>

      </ThemedView>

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
