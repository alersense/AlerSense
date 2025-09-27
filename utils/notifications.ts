import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) {
    console.log('Must use physical device for Push Notifications');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Failed to get push token for push notification!');
    return null;
  }

  // ✅ Burada projectId veriyoruz
  const token = (
    await Notifications.getExpoPushTokenAsync({
      projectId: 'a190d37f-6f9d-4f76-ab1b-db17228d9d1c' // aşağıda nasıl bulacağın var
    })
  ).data;

  console.log('Expo push token:', token);
  return token;
}
