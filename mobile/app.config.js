module.exports = ({ config }) => {
  const appEnv = process.env.APP_ENV || "development";
  const buildNumber =
    process.env.IOS_BUILD_NUMBER ||
    process.env.EAS_BUILD_BUILD_NUMBER ||
    config.ios?.buildNumber ||
    "1";
  const physicalLibraryBase = (process.env.EXPO_PUBLIC_PHYSICAL_LIBRARY_BASE || "http://197.234.48.242:4000").trim();
  const physicalLibraryUsesHttp = /^http:\/\//i.test(physicalLibraryBase);

  // Ensure Ionicons font is bundled in EAS builds (relative to project root)
  const iconFontPath =
    "./node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Ionicons.ttf";

  return {
    ...config,
    orientation: "default",
    plugins: [
      ...(config.plugins || []),
      ["expo-font", { fonts: [iconFontPath] }],
      // Native Android build configuration. On SDK 58 (RN 0.88) edge-to-edge is
      // built into React Native; use expo-status-bar for icon style only (no bar colors).
      [
        "expo-build-properties",
        {
          android: {
            // React Native 0.88 compiles against API 37. Play still requires target API 36+.
            compileSdkVersion: 37,
            targetSdkVersion: 36,
            // Physical library catalog is served over HTTP; keep cleartext when needed.
            usesCleartextTraffic: appEnv !== "production" || physicalLibraryUsesHttp,
            enableMinifyInReleaseBuilds: true,
            enableShrinkResourcesInReleaseBuilds: true,
            extraProguardRules: [
              "-keep class com.facebook.react.** { *; }",
              "-keep class com.facebook.hermes.** { *; }",
              "-keep class com.facebook.jni.** { *; }",
              "-dontwarn com.facebook.react.**",
              "-keep class expo.modules.** { *; }",
            ].join("\n"),
          },
        },
      ],
    ],
    ios: {
      ...config.ios,
      buildNumber,
      ...(process.env.APPLE_TEAM_ID ? { appleTeamId: process.env.APPLE_TEAM_ID } : {}),
      entitlements: {
        "aps-environment": appEnv === "production" ? "production" : "development",
      },
      infoPlist: {
        CFBundleDisplayName: "NASS Library",
        ITSAppUsesNonExemptEncryption: false,
        // Physical library catalog API is served over HTTP on this host.
        NSAppTransportSecurity: {
          NSExceptionDomains: {
            "197.234.48.242": {
              NSExceptionAllowsInsecureHTTPLoads: true,
              NSIncludesSubdomains: false,
            },
          },
        },
      },
    },
    android: {
      ...config.android,
      // Android version code comes from app.json (android.versionCode); must be
      // incremented for each Play Store release.
      versionCode: config.android?.versionCode || parseInt(buildNumber, 10) || 1,
    },
    extra: {
      ...config.extra,
      appEnv,
      eas: {
        projectId: "673f1618-4baa-4d65-97ae-445590225377",
      },
    },
  };
};
