import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context"; // ✅ eklendi

const backgroundColor = "#7DAAA5";
const boxBackground = "#448F88";
const textColor = "#000";

const days = [
  {
    title: "MONDAY",
    bullets: [
      "Humidity is expected to start high in the morning (around 80%) and gradually decrease by midday.",
      "The day may feel muggy, especially during early hours.",
      "Indoor ventilation might be necessary.",
    ],
  },
  {
    title: "TUESDAY",
    bullets: [
      "A drier air mass may move in, keeping humidity levels moderate (55–65%).",
      "Outdoor activities should feel more comfortable.",
      "Low chance of moisture buildup indoors.",
    ],
  },
  {
    title: "WEDNESDAY",
    bullets: [
      "Humidity will likely rise again in the afternoon due to warmer temperatures.",
      "Evening might feel sticky and slightly uncomfortable.",
      "Consider using a dehumidifier if indoors for long periods.",
    ],
  },
  {
    title: "THURSDAY",
    bullets: [
      "Forecast suggests high humidity throughout the day, peaking at around 85%.",
      "This can make the air feel muggy and oppressive.",
      "Increased risk of mold or dampness in poorly ventilated areas.",
    ],
  },
  {
    title: "FRIDAY",
    bullets: [
      "Possible thunderstorms or rain may push humidity above 90%.",
      "Expect condensation on windows and humid indoor conditions.",
      "Sensitive individuals may feel more tired or sluggish.",
    ],
  },
  {
    title: "SATURDAY",
    bullets: [
      "A shift in wind patterns could bring drier conditions.",
      "Humidity might drop into more comfortable levels (around 60%).",
      "A good opportunity to air out rooms and dry laundry.",
    ],
  },
  {
    title: "SUNDAY",
    bullets: [
      "Humidity is expected to remain stable and moderate.",
      "No major discomfort is expected.",
      "Ideal day for outdoor plans or exercise.",
    ],
  },
];

export default function HumidityScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}> {/* ✅ çakışma önlendi */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 🔙 Geri Oku */}
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={28} color={textColor} />
        </TouchableOpacity>

        {/* 🧠 Logo */}
        <View style={styles.logoContainer}>
          <Image
            source={require("../assets/logo.png")} // logo yolunu kendi proje yapına göre ayarla
            style={styles.logo}
          />
        </View>

        {/* 🧾 Başlık */}
        <View style={styles.titleBox}>
          <Text style={styles.titleText}>Weekly Humidity Analysis</Text>
        </View>

        {/* 📅 Günlük Kutular */}
        {days.map((day, index) => (
          <View key={index} style={styles.dayContainer}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayTitle}>{day.title}</Text>
            </View>

            <View style={styles.dayBody}>
              {day.bullets.map((bullet, idx) => (
                <Text key={idx} style={styles.bullet}>
                  • {bullet}
                </Text>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor,
  },
  scroll: {
    flex: 1,
    backgroundColor,
  },
  backButton: {
    marginBottom: 10,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 12,
  },
  logo: {
    width: 100,
    height: 100,
    resizeMode: "contain",
  },
  titleBox: {
    alignItems: "center",
    marginBottom: 20,
  },
  titleText: {
    fontSize: 22,
    fontWeight: "bold",
    color: textColor,
    backgroundColor: boxBackground,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  dayContainer: {
    marginBottom: 16,
    borderRadius: 8,
    overflow: "hidden",
  },
  dayHeader: {
    backgroundColor: boxBackground,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  dayTitle: {
    fontWeight: "bold",
    fontSize: 18,
    color: textColor,
  },
  dayBody: {
    backgroundColor: boxBackground,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#00000033",
  },
  bullet: {
    color: textColor,
    marginBottom: 4,
    lineHeight: 20,
  },
});
