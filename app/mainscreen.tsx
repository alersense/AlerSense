import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const API_KEY = "";
const API_URL = "http://10.203.199.24:3333";

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets(); 
  const rawParams = useLocalSearchParams();
  const userEmail = Array.isArray(rawParams.email)
    ? rawParams.email[0]
    : (rawParams.email as string | undefined);

  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [userAllergies, setUserAllergies] = useState<string[]>([]);
  const [userConditions, setUserConditions] = useState<string[]>([]);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!userEmail) return;
    const fetchProfile = async () => {
      try {
        const res = await fetch(`${API_URL}/user/profile?email=${encodeURIComponent(userEmail)}`);
        const data = await res.json();
    
        let allergies: string[] = [];
        if (Array.isArray(data.allergies)) {
          allergies = data.allergies;
        } else if (typeof data.allergies === "string") {
          allergies = data.allergies.split(",").map((a: string) => a.trim());
        }
        setUserAllergies(allergies);
    
        let conditions: string[] = [];
        if (Array.isArray(data.conditions)) {
          conditions = data.conditions;
        } else if (typeof data.conditions === "string") {
          conditions = data.conditions.split(",").map((c: string) => c.trim());
        }
        setUserConditions(conditions);
    
      } catch (err) {
        console.error("Profil alınamadı:", err);
      }
    };
    
    fetchProfile();
  }, [userEmail]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    try {
      const systemPrompt = {
        role: "system",
        content: `You are a professional digital health assistant. 
      The user has the following **allergies**: ${
          userAllergies.length ? userAllergies.join(", ") : "none"
        }, and the following **health conditions**: ${
          userConditions.length ? userConditions.join(", ") : "none"
        }.
      When you respond, always consider both their allergies and health conditions when giving advice, recommendations, or warnings. 
      Speak in fluent, friendly, and medically accurate English. Keep your tone supportive and clear.`,
      };
      
      const outboundMessages = [systemPrompt, ...messages, userMessage];
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: outboundMessages,
          temperature: 0.2,
          max_tokens: 800,
        }),
      });
      const data = await response.json();
      const assistantContent =
        data?.choices?.[0]?.message?.content ?? "Cevap alınamadı.";
      setMessages((prev) => [...prev, { role: "assistant", content: assistantContent }]);
    } catch (err) {
      console.error("Chat hatası:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <TouchableOpacity
        style={[styles.backButton, { top: insets.top + 8 }]} // ✅ çentik payı + biraz boşluk
        onPress={() => router.back()}
      >
        <View style={styles.backCircle}>
          <Ionicons name="arrow-back" size={22} color="#2b8a7e" />
        </View>
      </TouchableOpacity>

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <View style={[styles.allergyHeader, { marginTop: insets.top + 10 }]}>
        <Text style={styles.allergyHeaderText}>
          Allergies: {userAllergies.length ? userAllergies.join(", ") : "Yok"}
        </Text>
        <Text style={styles.allergyHeaderText}>
          Conditions: {userConditions.length ? userConditions.join(", ") : "Yok"}
        </Text>
      </View>


        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(_, i) => i.toString()}
          contentContainerStyle={{ paddingTop: 10 }}
          style={{ flex: 1, marginTop: 10 }}
          renderItem={({ item }) => (
            <View
              style={[
                styles.messageBubble,
                item.role === "user" ? styles.userBubble : styles.botBubble,
              ]}
            >
              <Text style={styles.messageText}>{item.content}</Text>
            </View>
          )}
        />

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="How can I help you..."
            placeholderTextColor="#555"
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, loading && { opacity: 0.6 }]}
            onPress={sendMessage}
            disabled={loading}
          >
            <Text style={styles.sendButtonText}>{loading ? "..." : "Send"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5",
  },
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: "#7DAAA5",
  },
  backButton: {
    position: "absolute",
    left: 16,
    zIndex: 20,
  },
  backCircle: {
    backgroundColor: "#fff",
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  allergyHeader: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "#6f9f95",
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  allergyHeaderText: { color: "#fff", fontSize: 13 },
  messageBubble: {
    padding: 12,
    borderRadius: 20,
    marginBottom: 8,
    maxWidth: "75%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
    elevation: 2,
  },
  userBubble: { backgroundColor: "#dcf8c6", alignSelf: "flex-end" },
  botBubble: { backgroundColor: "#f1f0f0", alignSelf: "flex-start" },
  messageText: { fontSize: 16, color: "#000" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: "#4A7C59",
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginLeft: 8,
  },
  sendButtonText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
});
