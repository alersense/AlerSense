import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { Button, View } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  } as Notifications.NotificationBehavior),
});


export default function TestNotif() {
  useEffect(() => {
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        alert("Bildirim izni verilmedi!");
      }
    })();
  }, []);

  const sendNotif = async () => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Test Bildirimi",
        body: "Bu bir test ",
      },
      trigger: { seconds: 2 } as Notifications.TimeIntervalTriggerInput,
    });
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Button title="Test Notification" onPress={sendNotif} />
    </View>
  );
}
