import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

export default function RegisterScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageColor, setMessageColor] = useState("red");

  // Telefonla test ediyorsun: Mac'inin LAN IP'si (telefondan /health gördüğün IP)
const API_URL =
Platform.OS === "ios" || Platform.OS === "android"
? "http://172.16.17.156:3333"   // Mac’inin LAN IP’si
: "http://localhost:3333";

console.log("API_URL =", API_URL);

const postJSON = async (url: string, body: any, ms = 8000) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({} as any));
    if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
    return data;
  } finally {
    clearTimeout(t);
  }
};

  // Şifre kriter kontrolü
  const lengthOk = password.length >= 5;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);

  const checkmark = (condition: boolean) => (condition ? "✅" : "❌");

  const handleContinue = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    const name = fullName.trim();
  
    if (!name || !trimmedEmail || !password || !confirmPassword) {
      setMessageColor("red"); setMessage("Please fill in all fields"); return;
    }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!emailOk) { setMessageColor("red"); setMessage("Invalid email"); return; }
    if (password !== confirmPassword) {
      setMessageColor("red"); setMessage("Passwords do not match"); return;
    }
    const lengthOk = password.length >= 5;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    if (!lengthOk || !hasUpper || !hasLower || !hasDigit) {
      setMessageColor("red"); setMessage("Password does not meet the required criteria"); return;
    }
  
    setMessage("");            // eski mesajı temizle
    setMessageColor("red");    // hata olursa kırmızı
    try {
      console.log("API_URL =", API_URL);
      console.log("POST /users payload:", { userId: trimmedEmail, name });
  
      await postJSON(`${API_URL}/users`, { userId: trimmedEmail, name });
  
      setMessageColor("green");
      setMessage("✅ Account created successfully!");
  
      // formu temizle
      setFullName(""); setEmail(""); setPassword(""); setConfirmPassword("");
  
      // yönlendir
      setTimeout(() => router.push("/mainpagee"), 800);
    } catch (err: any) {
      console.log("POST /users error:", err);
      const msg = err?.name === "AbortError" ? "Request timed out" : err?.message || "Network error";
      setMessageColor("red"); setMessage(msg);
    }
  };
  

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Image
            source={require("../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.logoText}>AlerSense</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>Create Your Account</Text>

        <TextInput
          style={styles.input}
          placeholder="full name"
          placeholderTextColor="#555"
          value={fullName}
          onChangeText={setFullName}
        />

        <TextInput
          style={styles.input}
          placeholder="email@domain.com"
          placeholderTextColor="#555"
          keyboardType="email-address"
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

        <TextInput
          style={styles.input}
          placeholder="confirm password"
          placeholderTextColor="#555"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {/* Şifre kriterleri */}
        <View style={styles.rulesContainer}>
          <Text style={styles.ruleText}>{checkmark(lengthOk)} At least 5 characters</Text>
          <Text style={styles.ruleText}>{checkmark(hasUpper)} Contains uppercase letter</Text>
          <Text style={styles.ruleText}>{checkmark(hasLower)} Contains lowercase letter</Text>
          <Text style={styles.ruleText}>{checkmark(hasDigit)} Contains a number</Text>
        </View>

        {/* Hata / Başarı mesajı */}
        {message ? (
          <Text style={{ color: messageColor, textAlign: "center", marginBottom: 10 }}>
            {message}
          </Text>
        ) : null}

        {/* Continue button */}
        {/* Ping API – geçici debug */}
<TouchableOpacity
  style={[styles.continueButton, { backgroundColor: "#2d6a66", marginBottom: 8 }]}
  onPress={async () => {
    try {
      const r = await fetch(`${API_URL}/health`);
      const j = await r.json();
      console.log("health:", j);
      setMessageColor("green");
      setMessage("API OK: " + (j?.ok ? "true" : "false"));
    } catch (e: any) {
      setMessageColor("red");
      setMessage("API ping failed: " + e.message);
    }
  }}
>
  <Text style={styles.continueText}>Ping API</Text>
</TouchableOpacity>

        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.continueText}>Continue</Text>
        </TouchableOpacity>

        {/* Login link */}
        <View style={styles.loginRow}>
          <Text style={{ color: "white" }}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push("/sign_in")}>
            <Text style={{ color: "#ff4081" }}>Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Bottom profile icon */}
      <View style={styles.bottomBar}>
        <Ionicons name="person-circle" size={50} color="white" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingBottom: 80,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logo: {
    width: 100,
    height: 100,
  },
  logoText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
    marginTop: 8,
  },
  title: {
    textAlign: "center",
    fontSize: 16,
    color: "white",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "white",
    color: "#000",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  continueButton: {
    backgroundColor: "#448f88",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  continueText: {
    color: "white",
    fontWeight: "bold",
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 14,
  },
  bottomBar: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  rulesContainer: {
    marginTop: 6,
    marginBottom: 8,
  },
  ruleText: {
    fontSize: 12,
    color: "#222",
    marginLeft: 4,
  },
});
