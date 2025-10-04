import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { checkEmail } from "../services/auth"; // ✅ email kontrol servisi
import { API_URL } from "../services/client";
import { registerForPushNotificationsAsync } from "../utils/notifications";


type EmailStatus = "idle" | "checking" | "available" | "taken";

export default function RegisterScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailStatus, setEmailStatus] = useState<EmailStatus>("idle");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageColor, setMessageColor] = useState("red");
  const [loading, setLoading] = useState(false);

  // Şifre kriter kontrolü (8 karaktere çekildi)
  const lengthOk = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const checkmark = (c: boolean) => (c ? "✅" : "❌");

  async function onEmailBlur() {
    const trimmed = email.trim().toLowerCase();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!trimmed || !emailOk) { setEmailStatus("idle"); return; }
    try {
      setEmailStatus("checking");
      const res = await checkEmail(trimmed);
      setEmailStatus(res?.exists ? "taken" : "available");
      if (res?.exists) {
        setMessageColor("red");
        setMessage("This email is already registered.");
      } else if (message === "This email is already registered.") {
        setMessage("");
      }
    } catch {
      setEmailStatus("idle"); // ağ hatasında formu kilitleme
    }
  }

  const handleContinue = async () => {
    if (loading) return;
  
    const trimmedEmail = email.trim().toLowerCase();
    const name = fullName.trim();
  
    if (!name || !trimmedEmail || !password || !confirmPassword) {
      setMessageColor("red");
      setMessage("Please fill in all fields");
      return;
    }
  
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!emailOk) {
      setMessageColor("red");
      setMessage("Invalid email");
      return;
    }
  
    if (password !== confirmPassword) {
      setMessageColor("red");
      setMessage("Passwords do not match");
      return;
    }
  
    if (!lengthOk || !hasUpper || !hasLower || !hasDigit) {
      setMessageColor("red");
      setMessage("Password does not meet the required criteria");
      return;
    }
  
    setLoading(true);
    try {
      // 1️⃣ Backend’e kullanıcı oluşturma isteği
      const res = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: trimmedEmail, password }),
      });
  
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
  
      // 2️⃣ Push token alma
      const token = await registerForPushNotificationsAsync();
  
      // 3️⃣ Backend’e push token kaydet
      if (token) {
        await fetch(`${API_URL}/me/push-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail, token }),
        });
      }
  
      // 4️⃣ Yönlendirme (email parametresiyle birlikte!)
      console.log("Navigating to /create_account_continue with:", {
        name,
        email: trimmedEmail,
      });
  
      router.push({
        pathname: "/create_account_continue",
        params: {
          name,
          email: trimmedEmail, // ✅ EKLENDİ
          password,
        },
      });
    } catch (err: any) {
      setMessageColor("red");
      setMessage(err?.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  };
  

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Image source={require("../assets/logo.png")} style={styles.logo} resizeMode="contain" />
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
          autoCapitalize="words"
          autoCorrect={false}
        />

        <TextInput
          style={styles.input}
          placeholder="email@domain.com"
          placeholderTextColor="#555"
          keyboardType="email-address"
          value={email}
          onChangeText={(t) => { setEmail(t); setEmailStatus("idle"); }}
          onBlur={onEmailBlur}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {emailStatus === "checking" && <Text style={{ color: "#eee", marginBottom: 6 }}>Checking email…</Text>}
        {emailStatus === "available" && <Text style={{ color: "#9BE09B", marginBottom: 6 }}>This email is available ✓</Text>}
        {emailStatus === "taken" && <Text style={{ color: "#ffb3b3", marginBottom: 6 }}>This email is already registered.</Text>}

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
          <Text style={styles.ruleText}>{checkmark(lengthOk)} At least 8 characters</Text>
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
        <TouchableOpacity
          style={[styles.continueButton, (loading || emailStatus === "checking" || emailStatus === "taken") && { opacity: 0.6 }]}
          onPress={handleContinue}
          disabled={loading || emailStatus === "checking" || emailStatus === "taken"}
        >
          <Text style={styles.continueText}>{loading ? "Please wait..." : "Continue"}</Text>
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
  container: { flex: 1, backgroundColor: "#7DAAA5" },
  scrollContent: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 16, paddingBottom: 80 },
  logoContainer: { alignItems: "center", marginBottom: 20 },
  logo: { width: 100, height: 100 },
  logoText: { fontSize: 18, fontWeight: "bold", color: "white", marginTop: 8 },
  title: { textAlign: "center", fontSize: 16, color: "white", marginBottom: 20 },
  input: { backgroundColor: "white", color: "#000", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, marginBottom: 12 },
  continueButton: { backgroundColor: "#448f88", paddingVertical: 12, borderRadius: 8, alignItems: "center", marginTop: 10 },
  continueText: { color: "white", fontWeight: "bold" },
  loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 14 },
  bottomBar: { position: "absolute", bottom: 20, left: 0, right: 0, alignItems: "center" },
  rulesContainer: { marginTop: 6, marginBottom: 8 },
  ruleText: { fontSize: 12, color: "#222", marginLeft: 4 },
});
