import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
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

export default function CreateAccountContinue() {
  const router = useRouter();

  // RegisterScreen’den gelen parametreler
  const { name, email, password } = useLocalSearchParams<{
    name: string;
    email: string;
    password: string;
  }>();

  // Parametreler yoksa geri yönlendir
  useEffect(() => {
    if (!name || !email || !password) {
      Alert.alert("Missing info", "Please fill account details first.");
      router.replace({
        pathname: "/mainpagee",
        params: { name: name },
      });
    }
  }, [name, email, password]);

  const [location, setLocation] = useState("");
  const [age, setAge] = useState("");

  // Allergy dropdown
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

  // Condition dropdown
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
  
  const API_URL =
    Platform.OS === "ios" || Platform.OS === "android"
      ? "http://192.168.2.69:3333"
      : "http://localhost:3333";

  const handleContinue = async () => {
    const numericAge = parseInt(age, 10);
    if (isNaN(numericAge) || numericAge < 1 || numericAge > 120) {
      Alert.alert("Invalid Age", "Please enter a valid age between 1 and 120.");
      return;
    }

    try {
      // 1) Şehirden tek sefer geocode
      const coords = location ? await geocodeCity(location) : null;
      if (coords) setCoords(coords.lat, coords.lon);
      // 2) Payload’a city + lat/lon ekle
      const payload = {
        name,
        email,
        password,
        age: numericAge,
        allergies: allergyValue,
        conditions: conditionValue,
        city: location,                 // backend’in /me’de city dönsün
        lat: coords?.lat ?? null,       // koordinatlar backend’e de gitsin (opsiyonel)
        lon: coords?.lon ?? null,
      };

      console.log("➡️ Sending payload:", payload);
      if (coords) {
        console.log("Geocoded coords:", coords);
      } else if (location) {
        console.log("Geocoding failed for:", location);
      }

      // 3) Kayıt isteği
      const res = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);

      Alert.alert("Account created", `${data.user.name} (${data.user.email})`);

      // 4) İstersen lat/lon’u route paramıyla Home’a da taşı (hemen kullanmak için)
      router.replace({
        pathname: "/mainpagee",
        params: {
          name: data.user.name,
          lat: coords?.lat?.toString() ?? "",
          lon: coords?.lon?.toString() ?? "",
        },
      });
    } catch (e: any) {
      Alert.alert("Create failed", e.message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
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

        {/* Location */}
        <TextInput
          style={styles.input}
          placeholder="Location"
          placeholderTextColor="#888"
          value={location}
          onChangeText={setLocation}
        />

        {/* Age */}
        <TextInput
          style={styles.input}
          placeholder="Age"
          placeholderTextColor="#888"
          value={age}
          onChangeText={(text) => setAge(text.replace(/[^0-9]/g, ""))}
          keyboardType="numeric"
          maxLength={3}
        />

        {/* Allergy dropdown */}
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

        {/* Condition dropdown */}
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

        {/* Continue Button */}
        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#7daaa5",
    padding: 20,
    justifyContent: "center",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logoText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
    marginTop: 8,
  },
  logo: {
    width: 100,
    height: 100,
  },
  input: {
    width: "100%",
    backgroundColor: "white",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  label: {
    color: "white",
    fontSize: 14,
    marginBottom: 4,
  },
  dropdown: {
    width: "100%",
    borderColor: "#ccc",
    borderRadius: 8,
  },
  dropdownContainer: {
    borderColor: "#ccc",
  },
  continueButton: {
    width: "100%",
    backgroundColor: "#448f88",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  continueButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
});
