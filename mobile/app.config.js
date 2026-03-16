const base = require("./app.json");
const path = require("path");

const appEnv = process.env.APP_ENV || "development";
const buildNumber = process.env.EAS_BUILD_BUILD_NUMBER || "1";

// Ensure Ionicons font is bundled in EAS builds (use absolute path so plugin finds it)
const iconFontPath = path.join(
  __dirname,
  "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf"
);

module.exports = {
  ...base.expo,
  orientation: "default",
  plugins: [
    ...(base.expo.plugins || []),
    ["expo-font", { fonts: [iconFontPath] }],
  ],
  ios: {
    ...base.expo.ios,
    buildNumber,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    ...base.expo.android,
    versionCode: parseInt(buildNumber, 10) || 1,
    // Allow HTTP only for dev/preview; production should use HTTPS
    usesCleartextTraffic: appEnv !== "production",
  },
  extra: {
    appEnv,
    eas: {
      projectId: "9ef24d01-cf70-4577-b3cb-0f2ff5659747",
    },
  },
};
