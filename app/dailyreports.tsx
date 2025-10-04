import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'; // ✅ eklendi

const backgroundColor = '#7DAAA5';
const cardBackground = '#F2F2F2';
const textColor = '#000';

const screenWidth = Dimensions.get('window').width;

const recommendations = [
  [
    'High pollen count today. Consider wearing a mask when outside.',
    'Limit outdoor activities during 8:00–10:00. Keep windows closed to prevent pollens from entering your home.',
  ],
  [
    'Humidity is above 70%. Stay hydrated and avoid heavy fabrics.',
    'High humidity may cause discomfort, avoid intense outdoor activities.',
  ],
  [
    'It’s a sunny day! You should apply sunscreen minimum in 50 SPF.',
    'Protect your skin and eyes. Seek shade during midday hours to reduce UV exposure.',
  ],
  [
    'Thick fog expected! Drive carefully and use low beam headlights.',
    'Fog can make surfaces slippery! Watch your step when walking outside. Reduced oxygen levels may affect your asthma.',
  ],
];

export default function DailyReportScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}> {/* ✅ SafeAreaView ile sarmalandı */}
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
        {/* Header: Geri oku + Logo */}
        <View style={styles.header}>
          {/* Geri oku */}
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={28} color={textColor} />
          </TouchableOpacity>

          {/* Logo ortada */}
          <View style={styles.logoContainer}>
            <Image
              source={require('../assets/logo.png')}
              style={styles.logo}
            />
          </View>
        </View>

        {/* Başlık */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Daily Report</Text>
        </View>

        {/* Tavsiyeler */}
        {recommendations.map((lines, index) => (
          <View key={index} style={styles.card}>
            {lines.map((line, idx) => (
              <Text key={idx} style={styles.cardText}>
                • {line}
              </Text>
            ))}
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
  container: {
    flex: 1,
    backgroundColor,
  },
  header: {
    position: 'relative',
    height: 80,
    marginBottom: 16,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: 0,
    padding: 8,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  logo: {
    width: 80,
    height: 80,
    resizeMode: 'contain',
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: '#3B7D74',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  card: {
    backgroundColor: cardBackground,
    padding: 12,
    marginBottom: 16,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  cardText: {
    color: textColor,
    marginBottom: 4,
    lineHeight: 20,
  },
});
