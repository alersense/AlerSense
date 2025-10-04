import { useLocalSearchParams } from "expo-router";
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
import { SafeAreaView } from "react-native-safe-area-context";

const API_KEY = // ← OpenAI API key buraya
const API_URL = "http://10.202.199.98:3333"; // backend adresi

export default function ChatScreen() {
  const rawParams = useLocalSearchParams();
  const userEmail = Array.isArray(rawParams.email)
    ? rawParams.email[0]
    : (rawParams.email as string | undefined);

  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [userAllergies, setUserAllergies] = useState<string[]>([]);
  const flatListRef = useRef<FlatList>(null);

  // 🧠 Kullanıcı profilini çek
  useEffect(() => {
    if (!userEmail) {
      console.warn("⚠️ userEmail yok, route parametresini kontrol et!");
      return;
    }

    const fetchProfile = async () => {
      try {
        console.log("➡️ Fetching profile:", `${API_URL}/user/profile?email=${userEmail}`);
        const res = await fetch(`${API_URL}/user/profile?email=${encodeURIComponent(userEmail)}`);
        if (!res.ok) {
          console.warn("❌ Profil isteği başarısız:", res.status);
          return;
        }
        const data = await res.json();
        console.log("✅ Profil cevabı:", data);

        let allergies: string[] = [];
        if (Array.isArray(data.allergies)) {
          allergies = data.allergies;
        } else if (typeof data.allergies === "string") {
          allergies = data.allergies.split(",").map((a: string) => a.trim());
        }

        setUserAllergies(allergies);
      } catch (err) {
        console.error("Profil alınamadı:", err);
      }
    };

    fetchProfile();
  }, [userEmail]);

  // ✉️ Mesaj gönder
  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const systemPrompt = {
        role: "system",
        content: `Sen bir sağlık asistanısın. Kullanıcının alerjileri: ${
          userAllergies.length ? userAllergies.join(", ") : "yok"
        }. Bu alerjileri her cevabında dikkate al; eğer bir yiyecek veya madde alerji içeriyorsa açıkça uyar.`,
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

      if (!response.ok) {
        const text = await response.text().catch(() => `HTTP ${response.status}`);
        setMessages((prev) => [...prev, { role: "assistant", content: `Sunucu hatası: ${text}` }]);
        return;
      }

      const data = await response.json();
      const assistantContent =
        data?.choices?.[0]?.message?.content ?? "Cevap alınamadı.";

      setMessages((prev) => [...prev, { role: "assistant", content: assistantContent }]);
    } catch (err) {
      console.error("Chat hatası:", err);
      setMessages((prev) => [...prev, { role: "assistant", content: "Hata oluştu." }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  return (
    <SafeAreaView style={styles.safeArea}> {/* ✅ safe area eklendi */}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Alerji Başlığı */}
        <View style={styles.allergyHeader}>
          <Text style={styles.allergyHeaderText}>
            Alerjiler: {userAllergies.length ? userAllergies.join(", ") : "Yok"}
          </Text>
        </View>

        {/* Mesaj Listesi */}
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

        {/* Giriş Alanı */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Mesajınızı yazın..."
            placeholderTextColor="#555"
            multiline
          />
          <TouchableOpacity
            style={[styles.sendButton, loading && { opacity: 0.6 }]}
            onPress={sendMessage}
            disabled={loading}
          >
            <Text style={styles.sendButtonText}>{loading ? "..." : "Gönder"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ----------------- Styles ----------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#7DAAA5", // ✅ safe area da aynı renkte
  },
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: "#7DAAA5",
  },
  allergyHeader: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "#6f9f95",
    borderRadius: 8,
    alignSelf: "flex-start",
    marginTop: 8,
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
    marginBottom: 10,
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