import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { checkEmail } from "../services/auth"; // 👈 eklendi

type EmailStatus = "idle" | "checking" | "available" | "taken";

export default function RegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailStatus, setEmailStatus] = useState<EmailStatus>("idle"); // 👈 eklendi
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onEmailBlur() {
    const mail = email.trim().toLowerCase();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    if (!mail || !emailOk) { setEmailStatus("idle"); return; }

    try {
      setEmailStatus("checking");
      const res = await checkEmail(mail);
      setEmailStatus(res?.exists ? "taken" : "available");
    } catch {
      setEmailStatus("idle"); // ağ hatası → formu kilitlemeyelim
    }
  }

  const handleContinue = async () => {
    if (loading) return;

    const name = fullName.trim();
    const mail = email.trim().toLowerCase();

    if (!name || !mail || !password || !confirmPassword) {
      Alert.alert("Missing info", "Please fill in all fields.");
      return;
    }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    if (!emailOk) { Alert.alert("Invalid email", "Please enter a valid email address."); return; }
    if (password !== confirmPassword) { Alert.alert("Passwords do not match", "Please re-enter your password."); return; }

    const goodLen = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    if (!goodLen || !hasUpper || !hasLower || !hasDigit) {
      Alert.alert("Weak password", "Use at least 8 chars with upper, lower and a number.");
      return;
    }

    setLoading(true);
    try {
      // Yarış durumlarına karşı son kontrol:
      const exists = await checkEmail(mail).then(r => r?.exists).catch(() => false);
      if (exists) {
        setEmailStatus("taken");
        Alert.alert("Email in use", "This email is already registered.");
        return;
      }

      // 2. adıma geç (konum/alerji vs. burada toplanıyor)
      router.push({ pathname: "/create_account_continue", params: { name, email: mail, password } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image source={require("../assets/logo.png")} style={styles.logo} />
      <Text style={styles.title}>Create Your Account</Text>

      <TextInput
        style={styles.input}
        placeholder="full name"
        value={fullName}
        onChangeText={setFullName}
        placeholderTextColor="#ccc"
        autoCapitalize="words"
        autoCorrect={false}
      />

      <TextInput
        style={styles.input}
        placeholder="email@domain.com"
        value={email}
        onChangeText={(t) => { setEmail(t); setEmailStatus("idle"); }} // 👈 durum sıfırla
        onBlur={onEmailBlur} // 👈 blur’da kontrol et
        placeholderTextColor="#ccc"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {emailStatus === "checking" && <Text style={{ color: "#eee", marginBottom: 6 }}>Checking email…</Text>}
      {emailStatus === "available" && <Text style={{ color: "#9BE09B", marginBottom: 6 }}>This email is available ✓</Text>}
      {emailStatus === "taken" && <Text style={{ color: "#ffb3b3", marginBottom: 6 }}>This email is already registered.</Text>}

      <TextInput
        style={styles.input}
        placeholder="password"
        value={password}
        onChangeText={setPassword}
        placeholderTextColor="#ccc"
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="confirm password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholderTextColor="#ccc"
        secureTextEntry
      />

      <TouchableOpacity
        style={[styles.button, (loading || emailStatus === "checking" || emailStatus === "taken") && { opacity: 0.6 }]}
        onPress={handleContinue}
        disabled={loading || emailStatus === "checking" || emailStatus === "taken"} // 👈 butonu kilitle
      >
        <Text style={styles.buttonText}>{loading ? "Please wait..." : "Continue"}</Text>
      </TouchableOpacity>

      <Text style={styles.loginText}>
        Already have an account?{" "}
        <Text style={styles.loginLink} onPress={() => router.push("/sign_in")}>Login</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#79A7A8", alignItems: "center", justifyContent: "center", padding: 20 },
  logo: { width: 120, height: 120, resizeMode: "contain", marginBottom: 10 },
  title: { fontSize: 18, marginBottom: 16, fontWeight: "bold", color: "white" },
  input: { backgroundColor: "white", width: "100%", padding: 12, borderRadius: 8, marginVertical: 6 },
  button: { backgroundColor: "#41807B", paddingVertical: 10, paddingHorizontal: 24, borderRadius: 8, marginTop: 16, width: "100%", alignItems: "center" },
  buttonText: { color: "white", fontWeight: "bold" },
  loginText: { marginTop: 12, color: "#eee" },
  loginLink: { color: "#E0728E", fontWeight: "bold" },
});
