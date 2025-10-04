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
import DropDownPicker from "react-native-dropdown-picker";
import { SafeAreaView } from "react-native-safe-area-context"; // ✅ EKLENDİ
import { useAuth } from "../hooks/useAuth";
import { updatePassword, updateProfile } from "../services/user";

export default function SettingsScreen() {
  const router = useRouter();
  const { user, refreshMe, signOut } = useAuth();

  const [newUsername, setNewUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");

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

  // ----------------- Navigation -----------------
  const handleBack = () => router.back();
  const handleLogout = async () => {
    await signOut();
    router.replace("/create_account");
  };

  // ----------------- Handlers -----------------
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

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword) {
      setPasswordStatus("Fill both password fields");
      setTimeout(() => setPasswordStatus(""), 2000);
      return;
    }
    if (newPassword.length < 8) {
      setPasswordStatus("New password must be at least 8 characters");
      setTimeout(() => setPasswordStatus(""), 2000);
      return;
    }
    if (!user) {
      setPasswordStatus("Not logged in");
      setTimeout(() => setPasswordStatus(""), 2000);
      return;
    }

    try {
      await updatePassword(user.email, oldPassword, newPassword);
      setPasswordStatus("Password changed!");
      setOldPassword("");
      setNewPassword("");
    } catch (e: any) {
      setPasswordStatus("Failed: " + e.message);
    } finally {
      setTimeout(() => setPasswordStatus(""), 2000);
    }
  };

  const handleConfirmAllergies = async () => {
    if (!user) {
      setAllergyStatus("Not logged in");
      setTimeout(() => setAllergyStatus(""), 2000);
      return;
    }
    try {
      await updateProfile({ email: user.email, allergies: allergyValue });
      await refreshMe();
      setAllergyStatus("Allergies updated!");
    } catch (e: any) {
      setAllergyStatus("Failed: " + e.message);
    } finally {
      setTimeout(() => setAllergyStatus(""), 2000);
    }
  };

  // ----------------- UI -----------------
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.backButton}>⬅</Text>
          </TouchableOpacity>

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
        <TouchableOpacity style={styles.confirmButton} onPress={handleChangeUsername}>
          <Text style={styles.buttonText}>Confirm</Text>
        </TouchableOpacity>
        {usernameStatus ? <Text style={styles.statusText}>{usernameStatus}</Text> : null}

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
        <TouchableOpacity style={styles.confirmButton} onPress={handleChangePassword}>
          <Text style={styles.buttonText}>Confirm</Text>
        </TouchableOpacity>
        {passwordStatus ? <Text style={styles.statusText}>{passwordStatus}</Text> : null}

        {/* Allergies */}
        <Text style={styles.sectionTitle}>Allergies</Text>
        <View style={{ zIndex: 3000, width: "100%", marginBottom: 16 }}>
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
        <TouchableOpacity style={styles.confirmButton} onPress={handleConfirmAllergies}>
          <Text style={styles.buttonText}>Confirm</Text>
        </TouchableOpacity>
        {allergyStatus ? <Text style={styles.statusText}>{allergyStatus}</Text> : null}

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.buttonText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7BA7A1",
  },
  container: {
    flexGrow: 1,
    backgroundColor: "#7BA7A1",
    padding: 24,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  backButton: { fontSize: 24, color: "black" },
  headerText: { fontSize: 22, color: "black", fontWeight: "bold" },
  logo: { width: 60, height: 60, resizeMode: "contain" },
  sectionTitle: {
    color: "black",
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
  statusText: { marginTop: 8, color: "white", fontSize: 14, textAlign: "center" },
  logoutButton: {
    backgroundColor: "#4B8E89",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 24,
  },
});
