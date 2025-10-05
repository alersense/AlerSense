import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../hooks/useAuth";
import { checkEmail } from "../services/auth";
import { API_URL } from "../services/client";
import { registerForPushNotificationsAsync } from "../utils/notifications";

type EmailStatus = "idle" | "checking" | "available" | "taken";

export default function RegisterScreen() {
  const router = useRouter();
  const { signIn } = useAuth(); 

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailStatus, setEmailStatus] = useState<EmailStatus>("idle");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageColor, setMessageColor] = useState("red");
  const [loading, setLoading] = useState(false);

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
      setEmailStatus("idle");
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
      const res = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: trimmedEmail, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const token = await registerForPushNotificationsAsync();
      if (token) {
        await fetch(`${API_URL}/me/push-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail, token }),
        });
      }

      const loginRes = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const loginData = await loginRes.json();
      if (!loginRes.ok) throw new Error(loginData.error || "Login failed");

      await signIn(trimmedEmail, password);

      router.replace("/mainpagee");

    } catch (err: any) {
      console.error("Register error:", err);
      setMessageColor("red");
      setMessage(err?.message ?? "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.logoContainer}>
          <Image source={require("../assets/logo.png")} style={styles.logo} resizeMode="contain" />
          <Text style={styles.logoText}>AlerSense</Text>
        </View>

        <Text style={styles.title}>Create Your Account</Text>

        <TextInput
          style={styles.input}
          placeholder="Full name"
          value={fullName}
          onChangeText={setFullName}
        />
        <TextInput
          style={styles.input}
          placeholder="email@domain.com"
          value={email}
          onChangeText={(t) => { setEmail(t); setEmailStatus("idle"); }}
          onBlur={onEmailBlur}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          style={styles.input}
          placeholder="confirm password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        {message ? (
          <Text style={{ color: messageColor, textAlign: "center" }}>
            {message}
          </Text>
        ) : null}

        <TouchableOpacity
          style={[styles.continueButton, loading && { opacity: 0.6 }]}
          onPress={handleContinue}
          disabled={loading}
        >
          <Text style={styles.continueText}>{loading ? "Please wait..." : "Continue"}</Text>
        </TouchableOpacity>

        <View style={styles.loginRow}>
          <Text style={{ color: "white" }}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push("/sign_in")}>
            <Text style={{ color: "#ff4081" }}>Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#7DAAA5" },
  scrollContent: { flexGrow: 1, justifyContent: "center", padding: 16 },
  logoContainer: { alignItems: "center", marginBottom: 20 },
  logo: { width: 100, height: 100 },
  logoText: { fontSize: 18, fontWeight: "bold", color: "white", marginTop: 8 },
  title: { textAlign: "center", fontSize: 16, color: "white", marginBottom: 20 },
  input: { backgroundColor: "white", color: "#000", padding: 12, borderRadius: 8, marginBottom: 10 },
  continueButton: { backgroundColor: "#448f88", paddingVertical: 12, borderRadius: 8, alignItems: "center" },
  continueText: { color: "white", fontWeight: "bold" },
  loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 14 },
});
