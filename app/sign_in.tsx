// app/signin.tsx  (veya mevcut SignInScreen dosyan)
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../hooks/useAuth"; // 👈 EK
import { API_URL } from "../services/client";
import { registerForPushNotificationsAsync } from "../utils/notifications";

export default function SignInScreen() {
  const router = useRouter();
  const { signIn, user } = useAuth();        // 👈 EK

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      //////////////////////////////
      console.log(
      "Navigating to /mainpagee with:",
      "lat:", user.lat,
      "lon:", user.lon,
      "name:", user.name ?? email
      );////////////////////////////
      router.replace({
        pathname: "/mainpagee",
        params: {
          lat: user.lat?.toString() ?? "",
          lon: user.lon?.toString() ?? "",
          name: user.name ?? email,
          email: user.email ?? email,
        },
      });
    }
  }, [user]);
  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }
    try {
      setLoading(true);
      // önce login
      const u = await signIn(email, password);
  
      // login başarılı -> push token al ve backend’e gönder
      const token = await registerForPushNotificationsAsync();
      if (token) {
        await fetch(`${API_URL}/me/push-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email, token }),
        });
      }
  
      // yönlendirme useEffect ile zaten yapılacak
    } catch (err: any) {
      Alert.alert("Login failed", err?.message ?? "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Logo */}
      <View style={styles.logoContainer}>
        <Image source={require("../assets/logo.png")} style={styles.logo} resizeMode="contain" />
        <Text style={styles.logoText}>AlerSense</Text>
      </View>

      <Text style={styles.title}>Log in to your Account</Text>

      <TextInput
        style={styles.input}
        placeholder="email@domain.com"
        placeholderTextColor="#555"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="password"
        placeholderTextColor="#555"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.continueButton} onPress={handleSignIn} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.continueText}>Sign in</Text>}
      </TouchableOpacity>

      <View style={styles.loginRow}>
        <Text style={{ color: "white" }}>Don't have an account? </Text>
        <TouchableOpacity onPress={() => router.push("/create_account")}>
          <Text style={{ color: "#ff4081" }}>Sign up</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.legal}>
        By clicking continue, you agree to our{" "}
        <Text style={styles.legalLink}>Terms of Service</Text> and{" "}
        <Text style={styles.legalLink}>Privacy Policy</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#7DAAA5", justifyContent: "center", paddingHorizontal: 16, paddingBottom: 40 },
  logoContainer: { alignItems: "center", marginBottom: 20 },
  logo: { width: 100, height: 100 },
  logoText: { fontSize: 18, fontWeight: "bold", color: "white", marginTop: 8 },
  title: { textAlign: "center", fontSize: 16, color: "white", marginBottom: 20 },
  input: { backgroundColor: "white", color: "#000", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, marginBottom: 12 },
  continueButton: { backgroundColor: "#448f88", paddingVertical: 12, borderRadius: 8, alignItems: "center", marginTop: 10 },
  continueText: { color: "white", fontWeight: "bold" },
  loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 14 },
  legal: { fontSize: 12, color: "white", textAlign: "center", marginTop: 20 },
  legalLink: { color: "#ff4081", textDecorationLine: "underline" },
});