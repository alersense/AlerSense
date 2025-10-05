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
import DropDownPicker from "react-native-dropdown-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../hooks/useAuth";
import { geocodeCity } from "../services/geocode";
import { setCoords } from "../services/openMeteo";
import { updatePassword, updateProfile } from "../services/user";

export default function SettingsScreen() {
  const router = useRouter();
  const { user, refreshMe, signOut } = useAuth();

  // Username
  const [newUsername, setNewUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState("");

  // Password
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");

  // Allergies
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
  const [allergyStatus, setAllergyStatus] = useState("");

  // Conditions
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
  const [conditionStatus, setConditionStatus] = useState("");

  // Location
  const [newLocation, setNewLocation] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [loadingLocation, setLoadingLocation] = useState(false);

  // 🔙 Logout
  const handleLogout = async () => {
    await signOut();
    router.replace("/create_account");
  };

  // 🔤 Change Username
  const handleChangeUsername = async () => {
    if (!newUsername) return setUsernameStatus("Please enter a new username");
    if (!user) return setUsernameStatus("Not logged in");
    try {
      await updateProfile({ email: user.email, name: newUsername });
      await refreshMe();
      setUsernameStatus(`Username changed to "${newUsername}"!`);
    } catch (e: any) {
      setUsernameStatus("Failed: " + e.message);
    }
  };

  // 🔒 Change Password
  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword)
      return setPasswordStatus("Fill both password fields");
    if (newPassword.length < 8)
      return setPasswordStatus("Password must be at least 8 characters");
    if (!user) return setPasswordStatus("Not logged in");

    try {
      await updatePassword(user.email, oldPassword, newPassword);
      setPasswordStatus("Password changed!");
      setOldPassword("");
      setNewPassword("");
    } catch (e: any) {
      setPasswordStatus("Failed: " + e.message);
    }
  };

  // 🌿 Update Allergies
  const handleConfirmAllergies = async () => {
    if (!user) return setAllergyStatus("Not logged in");
    try {
      await updateProfile({ email: user.email, allergies: allergyValue });
      await refreshMe();
      setAllergyStatus("Allergies updated!");
    } catch (e: any) {
      setAllergyStatus("Failed: " + e.message);
    }
  };

  // 💊 Update Conditions
  const handleConfirmConditions = async () => {
    if (!user) return setConditionStatus("Not logged in");
    try {
      await updateProfile({ email: user.email, conditions: conditionValue });
      await refreshMe();
      setConditionStatus("Conditions updated!");
    } catch (e: any) {
      setConditionStatus("Failed: " + e.message);
    }
  };

  // 📍 Update Location
  const handleConfirmLocation = async () => {
    if (!newLocation.trim()) return setLocationStatus("Please enter a location");
    if (!user) return setLocationStatus("Not logged in");
    setLoadingLocation(true);
    try {
      const coords = await geocodeCity(newLocation.trim());
      if (coords) setCoords(coords.lat, coords.lon);

      await updateProfile({
        email: user.email,
        city: newLocation.trim(),
        lat: coords?.lat,
        lon: coords?.lon,
      });

      await refreshMe();
      setLocationStatus(`Location updated to "${newLocation}"`);
    } catch (e: any) {
      console.error("Location update error:", e);
      setLocationStatus("Failed to update location");
    } finally {
      setLoadingLocation(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <View style={styles.innerContainer}>
        {/* 🔙 Back button */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <View style={styles.backIconWrapper}>
            <Ionicons name="arrow-back" size={24} color="#2b8a7e" />
          </View>
        </TouchableOpacity>

        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerText}>Profile Settings</Text>
            <Image source={require("../assets/logo.png")} style={styles.logo} />
          </View>

          {/* Username */}
          <Text style={styles.sectionTitle}>Change Username</Text>
          <TextInput
            style={styles.input}
            placeholder="New Username"
            placeholderTextColor="#555"
            value={newUsername}
            onChangeText={setNewUsername}
          />
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleChangeUsername}
          >
            <Text style={styles.buttonText}>Confirm</Text>
          </TouchableOpacity>
          {usernameStatus ? (
            <Text style={styles.statusText}>{usernameStatus}</Text>
          ) : null}

          {/* Password */}
          <Text style={styles.sectionTitle}>Change Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Old Password"
            secureTextEntry
            placeholderTextColor="#555"
            value={oldPassword}
            onChangeText={setOldPassword}
          />
          <TextInput
            style={styles.input}
            placeholder="New Password"
            secureTextEntry
            placeholderTextColor="#555"
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleChangePassword}
          >
            <Text style={styles.buttonText}>Confirm</Text>
          </TouchableOpacity>
          {passwordStatus ? (
            <Text style={styles.statusText}>{passwordStatus}</Text>
          ) : null}

          {/* Allergies */}
          <Text style={styles.sectionTitle}>Allergies</Text>
          <View style={{ zIndex: 3000, width: "100%", marginBottom: 40 }}>
            <DropDownPicker
              open={allergyOpen}
              value={allergyValue}
              items={allergyItems}
              setOpen={setAllergyOpen}
              setValue={setAllergyValue}
              setItems={setAllergyItems}
              placeholder="Select allergies"
              multiple
              mode="BADGE"
              listMode="SCROLLVIEW"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownContainer}
              textStyle={{ fontSize: 16 }}
            />
          </View>
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleConfirmAllergies}
          >
            <Text style={styles.buttonText}>Confirm</Text>
          </TouchableOpacity>
          {allergyStatus ? (
            <Text style={styles.statusText}>{allergyStatus}</Text>
          ) : null}

          {/* Health Conditions */}
          <Text style={styles.sectionTitle}>Health Conditions</Text>
          <View style={{ zIndex: 2000, width: "100%", marginBottom: 40 }}>
            <DropDownPicker
              open={conditionOpen}
              value={conditionValue}
              items={conditionItems}
              setOpen={setConditionOpen}
              setValue={setConditionValue}
              setItems={setConditionItems}
              placeholder="Select conditions"
              multiple
              mode="BADGE"
              listMode="SCROLLVIEW"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownContainer}
              textStyle={{ fontSize: 16 }}
            />
          </View>
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleConfirmConditions}
          >
            <Text style={styles.buttonText}>Confirm</Text>
          </TouchableOpacity>
          {conditionStatus ? (
            <Text style={styles.statusText}>{conditionStatus}</Text>
          ) : null}

          {/* Location */}
          <Text style={styles.sectionTitle}>Location</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your city"
            placeholderTextColor="#555"
            value={newLocation}
            onChangeText={setNewLocation}
          />
          <TouchableOpacity
            style={[styles.confirmButton, loadingLocation && { opacity: 0.6 }]}
            onPress={handleConfirmLocation}
            disabled={loadingLocation}
          >
            <Text style={styles.buttonText}>
              {loadingLocation ? "Updating..." : "Confirm"}
            </Text>
          </TouchableOpacity>
          {locationStatus ? (
            <Text style={styles.statusText}>{locationStatus}</Text>
          ) : null}

          {/* Logout */}
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.buttonText}>Log out</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#7BA7A1" },
  innerContainer: { flex: 1, backgroundColor: "#7BA7A1" },
  backButton: { position: "absolute", top: 12, left: 16, zIndex: 20 },
  backIconWrapper: {
    backgroundColor: "#fff",
    borderRadius: 30,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#7BA7A1",
    padding: 24,
    paddingTop: 60,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  headerText: { fontSize: 22, color: "white", fontWeight: "bold" },
  logo: { width: 60, height: 60, resizeMode: "contain" },
  sectionTitle: {
    color: "white",
    fontWeight: "bold",
    fontSize: 18,
    marginTop: 24,
    marginBottom: 12,
  },
  input: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 14,
    marginVertical: 8,
    fontSize: 16,
  },
  confirmButton: {
    backgroundColor: "#4B8E89",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 6,
  },
  buttonText: { color: "white", fontWeight: "bold", fontSize: 16 },
  dropdown: { width: "100%", borderColor: "#ccc", borderRadius: 10, height: 50 },
  dropdownContainer: { borderColor: "#ccc" },
  statusText: {
    marginTop: 8,
    color: "white",
    fontSize: 14,
    textAlign: "center",
  },
  logoutButton: {
    backgroundColor: "#4B8E89",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 32,
  },
});
