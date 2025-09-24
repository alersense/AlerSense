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

export default function SettingsScreen() {
  const router = useRouter();

  // Kullanıcı email'i (login sonrası context/store’dan alınmalı)
  const userEmail = "user@example.com";

  // Form state
  const [oldUsername, setOldUsername] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState("");

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");

  const [allergies, setAllergies] = useState<string[]>([]);
  const [customAllergy, setCustomAllergy] = useState("");
  const [allergyStatus, setAllergyStatus] = useState("");

  // Navigation
  const handleBack = () => router.back();
  const handleLogout = () => router.push("/login");

  // ----------------- HANDLERS -----------------

  // Username
  const handleChangeUsername = () => {
    if (!oldUsername || !newUsername) return;
    setUsernameStatus('Username changed from "${oldUsername}" to "${newUsername}"!');
    setOldUsername("");
    setNewUsername("");
    setTimeout(() => setUsernameStatus(""), 2000);
  };

  // Password
  const handleChangePassword = () => {
    if (!oldPassword || !newPassword) {
      setPasswordStatus("Fill both password fields");
      setTimeout(() => setPasswordStatus(""), 2000);
      return;
    }
    if (newPassword.length < 5) {
      setPasswordStatus("New password must be at least 5 characters");
      setTimeout(() => setPasswordStatus(""), 2000);
      return;
    }
    setPasswordStatus("Password changed!");
    setOldPassword("");
    setNewPassword("");
    setTimeout(() => setPasswordStatus(""), 2000);
  };

  // Allergies
  const addAllergy = () => {
    if (customAllergy && !allergies.includes(customAllergy)) {
      setAllergies([...allergies, customAllergy]);
      setAllergyStatus('"${customAllergy}" added');
      setCustomAllergy("");
      setTimeout(() => setAllergyStatus(""), 2000);
    }
  };

  const removeAllergy = (allergy: string) => {
    setAllergies(allergies.filter((a) => a !== allergy));
    setAllergyStatus('"${allergy}" removed');
    setTimeout(() => setAllergyStatus(""), 2000);
  };

  const handleConfirmAllergies = () => {
    setAllergyStatus("Allergies updated!");
    setTimeout(() => setAllergyStatus(""), 2000);
  };

  // ----------------- UI -----------------
  return (
    <ScrollView contentContainerStyle={styles.container}>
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
        placeholder="Old Username"
        placeholderTextColor="#555"
        value={oldUsername}
        onChangeText={setOldUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="New Username"
        placeholderTextColor="#555"
        value={newUsername}
        onChangeText={setNewUsername}
      />
      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.confirmButton} onPress={handleChangeUsername}>
          <Text style={styles.buttonText}>Confirm</Text>
        </TouchableOpacity>
        {usernameStatus ? <Text style={styles.statusText}>{usernameStatus}</Text> : null}
      </View>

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
      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.confirmButton} onPress={handleChangePassword}>
          <Text style={styles.buttonText}>Confirm</Text>
        </TouchableOpacity>
        {passwordStatus ? <Text style={styles.statusText}>{passwordStatus}</Text> : null}
      </View>

      {/* Allergies */}
      <Text style={styles.sectionTitle}>Allergies</Text>
      <View style={[styles.row, { marginBottom: 6 }]}>
        <TextInput
          style={[styles.input, { flex: 1, marginRight: 6 }]}
          placeholder="Add allergy"
          placeholderTextColor="#555"
          value={customAllergy}
          onChangeText={setCustomAllergy}
        />
        <TouchableOpacity style={styles.icon} onPress={addAllergy}>
          <Text style={{ fontSize: 18 }}>＋</Text>
        </TouchableOpacity>
      </View>
      {allergyStatus ? <Text style={styles.statusText}>{allergyStatus}</Text> : null}
      <View style={styles.textBox}>
        {allergies.length === 0 ? (
          <Text style={{ color: "#555" }}>No allergies added.</Text>
        ) : (
          allergies.map((allergy, idx) => (
            <View key={idx} style={styles.selectedRow}>
              <Text style={{ flex: 1 }}>{allergy}</Text>
              <TouchableOpacity onPress={() => removeAllergy(allergy)}>
                <Text style={{ color: "red", fontWeight: "bold" }}>Remove</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.confirmButton} onPress={handleConfirmAllergies}>
          <Text style={styles.buttonText}>Confirm</Text>
        </TouchableOpacity>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.buttonText}>Log out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#7BA7A1",
    flexGrow: 1,
    padding: 20,
    paddingTop: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  backButton: { fontSize: 20, color: "black" },
  headerText: { fontSize: 18, color: "black", fontWeight: "bold" },
  logo: { width: 60, height: 60, resizeMode: "contain" },
  row: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  sectionTitle: { color: "black", fontWeight: "bold", marginTop: 20, marginBottom: 10 },
  input: { backgroundColor: "white", borderRadius: 8, padding: 10, marginVertical: 5 },
  confirmButton: {
    backgroundColor: "#4B8E89",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    alignItems: "center",
  },
  buttonText: { color: "white", fontWeight: "bold" },
  buttonRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  icon: { backgroundColor: "#A5C3BF", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  textBox: { backgroundColor: "white", borderRadius: 10, marginTop: 10, padding: 10, minHeight: 80 },
  selectedRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 4 },
  statusText: { marginLeft: 10, color: "white", fontSize: 12 },
  logoutButton: {
    backgroundColor: "#4B8E89",
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: "center",
    marginTop: 20,
  },
});