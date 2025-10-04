// app/_layout.tsx
import { useColorScheme } from "@/hooks/useColorScheme";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context"; // ✅ SafeAreaProvider eklendi
import { AuthProvider } from "../hooks/useAuth"; // ✅ AuthProvider mevcut

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  if (!loaded) {
    return null; // fontlar yüklenene kadar bekle
  }

  return (
    <SafeAreaProvider> {/* ✅ SafeAreaProvider eklendi */}
      <AuthProvider>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <Stack
            screenOptions={{
              headerShown: false, // ✅ tüm header’ları gizle
              contentStyle: { backgroundColor: "#7DAAA5" }, // ✅ varsayılan arka plan
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="+not-found" />
          </Stack>

          {/* ✅ StatusBar ayarları */}
          <StatusBar style="light" backgroundColor="#7DAAA5" />
        </ThemeProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
