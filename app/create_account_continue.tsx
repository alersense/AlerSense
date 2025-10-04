import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { API_URL } from "../services/client";
import { geocodeCity } from "../services/geocode";
import { setCoords } from "../services/openMeteo";

import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import DropDownPicker from "react-native-dropdown-picker";
import { SafeAreaView } from "react-native-safe-area-context"; // ✅ eklendi

export default function CreateAccountContinue() {
  const router = useRouter();

  const raw = useLocalSearchParams();
  const name = Array.isArray(raw.name) ? raw.name[0] : (raw.name as string | undefined);
  const email = Array.isArray(raw.email) ? raw.email[0] : (raw.email as string | undefined);
  const password = Array.isArray(raw.password) ? raw.password[0] : (raw.password as string | undefined);

  useEffect(() => {
    if (!name || !email || !password) {
      Alert.alert("Missing info", "Please fill account details first.");
      router.replace("/create_account");
    }
  }, [name, email, password]);

  const [location, setLocation] = useState("");
  const [age, setAge] = useState("");

  const [allergyOpen, setAllergyOpen] = useState(false);
  const [allergyValue, setAllergyValue] = useState<string[]>([]);
  const [allergyItems, setAllergyItems] = useState([
    { label: "Pollen", value: "pollen" },
    { label: "Dust", value: "dust" },
    { label: "Peanuts", value: "peanuts" },
    { label: "Milk", value: "milk" },
    { label: "Eggs", value: "eggs" },
    { label: "Fish", value: "fish" },
    { label: "Shellfish", value: "shellfish" },
    { label: "Soy", value: "soy" },
    { label: "Wheat", value: "wheat" },
    { label: "Mold", value: "mold" },
  ]);

  const [conditionOpen, setConditionOpen] = useState(false);
  const [conditionValue, setConditionValue] = useState<string[]>([]);
  const [conditionItems, setConditionItems] = useState([
    { label: "Asthma", value: "asthma" },
    { label: "Sinusitis", value: "sinusitis" },
    { label: "Eczema", value: "eczema" },
    { label: "Hay Fever", value: "hay_fever" },
    { label: "Bronchitis", value: "bronchitis" },
    { label: "Rhinitis", value: "rhinitis" },
    { label: "Conjunctivitis", value: "conjunctivitis" },
    { label: "Food Allergy", value: "food_allergy" },
    { label: "Dust Allergy", value: "dust_allergy" },
    { label: "Skin Rash", value: "skin_rash" },
  ]);

  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (loading) return;
    setLoading(true);

    const numericAge = parseInt(age, 10);
    if (isNaN(numericAge) || numericAge < 1 || numericAge > 120) {
      setLoading(false);
      Alert.alert("Invalid Age", "Please enter a valid age between 1 and 120.");
      return;
    }
    if (!password || password.length < 8) {
      setLoading(false);
      Alert.alert("Weak password", "Password must be at least 8 characters.");
      return;
    }

    let coords: { lat: number; lon: number } | null = null;
    if (location?.trim()) {
      try {
        coords = await geocodeCity(location.trim());
        if (coords) setCoords(coords.lat, coords.lon);
      } catch {
        coords = null;
      }
    }

    const payload: any = {
      name,
      email: String(email).trim().toLowerCase(),
      age: numericAge,
      allergies: allergyValue,
      conditions: conditionValue,
      city: location.trim(),
    };
    if (coords) {
      payload.lat = coords.lat;
      payload.lon = coords.lon;
    }

    try {
      const res = await fetch(`${API_URL}/user/update-profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      Alert.alert("Account updated", `${name} (${email})`);

      router.replace({
        pathname: "/mainpagee",
        params: {
          name: name ?? "",
          lat: coords?.lat?.toString() ?? "",
          lon: coords?.lon?.toString() ?? "",
          email: email ?? "",
        },
      });
    } catch (e: any) {
      const msg = String(e?.message || e);
      if (msg.includes("409")) {
        Alert.alert("Email in use", "This email is already registered.");
      } else if (msg.includes("Network")) {
        Alert.alert("Network", "Please check your internet connection and try again.");
      } else {
        Alert.alert("Update failed", msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}> {/* ✅ SafeAreaView eklendi */}
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <View style={styles.logoContainer}>
            <Image source={require("../assets/logo.png")} style={styles.logo} resizeMode="contain" />
            <Text style={styles.logoText}>AlerSense</Text>
          </View>

          {/* Inputs */}
          <TextInput
            style={styles.input}
            placeholder="Location (optional)"
            placeholderTextColor="#888"
            value={location}
            onChangeText={setLocation}
          />

          <TextInput
            style={styles.input}
            placeholder="Age"
            placeholderTextColor="#888"
            value={age}
            onChangeText={(text) => setAge(text.replace(/[^0-9]/g, ""))}
            keyboardType="numeric"
            maxLength={3}
          />

          <View style={{ zIndex: 3000, width: "100%", marginBottom: 12 }}>
            <Text style={styles.label}>I am allergic to ...</Text>
            <DropDownPicker
              open={allergyOpen}
              value={allergyValue}
              items={allergyItems}
              setOpen={setAllergyOpen}
              setValue={setAllergyValue}
              setItems={setAllergyItems}
              placeholder="Pick options"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownContainer}
              multiple
              mode="BADGE"
              listMode="SCROLLVIEW"
            />
          </View>

          <View style={{ zIndex: 2000, width: "100%", marginBottom: 12 }}>
            <Text style={styles.label}>I have...</Text>
            <DropDownPicker
              open={conditionOpen}
              value={conditionValue}
              items={conditionItems}
              setOpen={setConditionOpen}
              setValue={setConditionValue}
              setItems={setConditionItems}
              placeholder="Pick options"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownContainer}
              multiple
              mode="BADGE"
              listMode="SCROLLVIEW"
            />
          </View>

          <TouchableOpacity
            style={[styles.continueButton, loading && { opacity: 0.6 }]}
            onPress={handleContinue}
            disabled={loading}
          >
            <Text style={styles.continueButtonText}>
              {loading ? "Please wait..." : "Continue"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#7DAAA5",
    padding: 20,
    justifyContent: "center",
  },
  logoContainer: { alignItems: "center", marginBottom: 20 },
  logoText: { fontSize: 18, fontWeight: "bold", color: "white", marginTop: 8 },
  logo: { width: 100, height: 100 },
  input: {
    width: "100%",
    backgroundColor: "white",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  label: { color: "white", fontSize: 14, marginBottom: 4 },
  dropdown: { width: "100%", borderColor: "#ccc", borderRadius: 8 },
  dropdownContainer: { borderColor: "#ccc" },
  continueButton: {
    width: "100%",
    backgroundColor: "#448f88",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  continueButtonText: { color: "white", fontSize: 16, fontWeight: "bold" },
});
