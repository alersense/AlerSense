import 'dotenv/config';

export default {
  expo: {
    name: "mySettingsApp",
    slug: "alersense",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "mysettingsapp",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.anonymous.mySettingsApp"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true,
      notification: {
        icon: "./assets/notification-icon.png",
        color: "#448f88"
      }
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff"
        }
      ],
      "expo-notifications",
      "expo-font",
      "expo-secure-store",
      "expo-web-browser"
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      eas: {
        projectId: "a190d37f-6f9d-4f76-ab1b-db17228d9d1c"
      },
      router: {},
      AWS_REGION: process.env.AWS_REGION,
      DDB_TABLE_USERS: process.env.DDB_TABLE_USERS,
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY
    },
    owner: "elifduman"
  }
};
