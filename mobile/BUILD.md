# Building the Android APK for download and testing

You can get an installable APK in two ways: **EAS Build (cloud)** or **local build**.

---

## Why you saw "Unable to load script" and a 142MB APK

- **"Unable to load script"** – The **debug** build (`assembleDebug`) does **not** embed the JavaScript bundle. The app expects Metro to be running, so when you install the APK on a device it fails to load the bundle. For a **standalone** APK that runs without a dev server, you must use a **release** build.
- **142MB size** – Debug builds are large (unminified JS, debug symbols, no shrinking). A **release** build embeds a minified bundle and is typically much smaller (often 30–60MB or less).

---

## Option 1: EAS Build (recommended — no Android SDK needed)

Build in the cloud and get a download link. The JS bundle is included and the APK is optimized.

### 1. Log in to Expo (one-time)

```bash
cd mobile
npx eas-cli login
```

Sign up or log in at [expo.dev](https://expo.dev).

### 2. Build the APK

```bash
npm run build:preview:android
```

- The **preview** profile produces an **APK** with the bundle embedded.
- When the build finishes, EAS gives you a **download link** (and shows it in the [Expo dashboard](https://expo.dev)).

### 3. Install on a device

Download the APK from the link and install it on any Android device (enable “Install from unknown sources” if prompted).

### 4. "Network request failed" on a physical device?

The APK is built with whatever **API URL** is set at build time. On a **physical phone**, `localhost` and `10.0.2.2` are not your computer—so the app must use a URL the phone can reach.

**For EAS builds:** set **`EXPO_PUBLIC_API_BASE`** before building:

- **Option A – EAS Dashboard:** [expo.dev](https://expo.dev) → your project → **Environment variables** → add `EXPO_PUBLIC_API_BASE` = your API URL (e.g. `https://api.yourapp.com/api` or for same‑WiFi testing `http://192.168.1.XXX:8000/api`).
- **Option B – CLI:**  
  `cd mobile` then  
  `npx eas-cli env:create --name EXPO_PUBLIC_API_BASE --value "https://your-api.com/api" --environment preview --visibility plain`

Then run **`npm run build:preview:android`** again so the new URL is baked into the APK.

**For local builds:** set `EXPO_PUBLIC_API_BASE` in `mobile/.env` to that same URL, then run your local build again.

---

## iOS preview build (EAS)

To build an iOS app for testing (internal distribution):

```bash
cd mobile
npm run build:preview:ios
```

- **First time:** Run the command **without** `--non-interactive`. EAS will prompt you to sign in with your **Apple Developer** account and set up distribution credentials (certificate + provisioning profile). After that, credentials are stored on EAS for future builds.
- **ITSAppUsesNonExemptEncryption** is set to `false` in `app.config.js` (app uses only standard HTTPS). If you use custom encryption, set it to `true` and complete the export compliance steps in App Store Connect.
- You need a paid [Apple Developer](https://developer.apple.com) account to install on real devices. For simulator-only builds, EAS can use different options.

---

## Option 2: Local build (no Expo account, needs Android SDK)

Build on your machine. Requires [Android Studio](https://developer.android.com/studio) (or Android SDK + NDK).

**SDK location:** Gradle needs the Android SDK path. Either set the `ANDROID_HOME` environment variable (e.g. `export ANDROID_HOME=$HOME/Library/Android/sdk` on macOS), or create `android/local.properties` with:

```properties
sdk.dir=/Users/pauliyaji/Library/Android/sdk
```

(Use your actual SDK path if Android Studio is installed elsewhere; `local.properties` is gitignored.)

**Important:** Use a **release** build so the JS bundle is embedded. Do **not** use `assembleDebug` for sharing; that build expects Metro and will show "Unable to load script" on devices.

### 1. Generate the native Android project (one-time, or after app.config changes)

```bash
cd mobile
npm run prebuild:android
```

### 2. Build the release APK (bundle is embedded; works on any device)

```bash
npm run build:apk:local
```

Or run Gradle directly from the `android` folder:

**macOS/Linux:**

```bash
cd android
./gradlew assembleRelease
```

**Windows (cmd):**

```bash
cd android
gradlew.bat assembleRelease
```

### 3. Find the APK

The APK will be at:

```
mobile/android/app/build/outputs/apk/release/app-release.apk
```

Copy this file to your device and install it. This APK includes the JS bundle and runs without Metro, and is smaller than the debug build.

---

## Summary

| Method              | Expo account | Android SDK | Bundle in APK | Typical size   |
|---------------------|--------------|-------------|---------------|----------------|
| EAS (preview)       | Yes          | No          | Yes           | ~30–60 MB      |
| Local **release**   | No           | Yes         | Yes           | ~30–60 MB      |
| Local **debug**     | No           | Yes         | **No** (Metro) | ~140+ MB       |

For “download and test on any device,” use **EAS Build** or a **local release** build. Avoid sharing the debug APK; it will show "Unable to load script" on devices.

---

## iOS App Store build (local, no EAS)

Build and export an App Store IPA on your Mac with Xcode. No Expo/EAS login required.

### Prerequisites

- macOS with **Xcode** installed
- **CocoaPods**: `brew install cocoapods`
- **Apple Developer Program** membership ($99/year)
- Apple ID signed into Xcode (**Xcode → Settings → Accounts**)

### 1. Production environment

`mobile/.env` is already set for production:

```env
EXPO_PUBLIC_API_BASE=https://naltf.com/mobile/public/api
APP_ENV=production
APPLE_TEAM_ID=XXXXXXXXXX   # your 10-character Team ID
```

Find your Team ID at [developer.apple.com/account](https://developer.apple.com/account) → Membership details.

### 2. Generate native iOS project (one-time / after config changes)

```bash
cd mobile
npm run prebuild:ios
npm run pod:ios
```

This creates `ios/NASSLibrary.xcworkspace`.

### 3. Build the App Store IPA

```bash
cd mobile
npm run build:ipa:local
```

Outputs:

- **Archive:** `mobile/build/NASSLibrary.xcarchive`
- **IPA:** `mobile/build/ipa/NASSLibrary.ipa`

### 4. Upload to App Store Connect

**Option A – Transporter (recommended):**

1. Install [Transporter](https://apps.apple.com/app/transporter/id1450874784) from the Mac App Store.
2. Drag `mobile/build/ipa/NASSLibrary.ipa` into Transporter and deliver.

**Option B – Xcode Organizer:**

```bash
open ios/NASSLibrary.xcworkspace
```

1. **Product → Archive** (if not already archived)
2. **Distribute App → App Store Connect → Upload**

### 5. App Store Connect

Create the app (if needed) with bundle ID **`com.naltf.nasslibrary`** (iOS), then complete:

- Screenshots (6.7" and 6.5" iPhone)
- Description and keywords
- **Public privacy policy URL**
- App Privacy questionnaire
- Age rating
- Export compliance: **No** (uses standard HTTPS only)

Release notes: see `RELEASE_NOTES_1.0.3_IOS.txt`.

### Version bumps

Before each upload, increase `ios.buildNumber` in `mobile/app.json`, then re-run `npm run prebuild:ios`.

| Field | File | Example |
| ----- | ---- | ------- |
| User-facing version | `app.json` → `version` | `1.0.3` |
| Build number | `app.json` → `ios.buildNumber` | `2`, `3`, … |

### Troubleshooting

- **"No script URL provided" / `unsanitizedScriptURLString = (null)`** — the app has no embedded JS bundle and Metro is not running.
  - **Debug in Xcode:** start Metro first: `cd mobile && npm start`, then Run in Xcode.
  - **Standalone / App Store build:** use the **Release** scheme (Debug skips bundling). Clean build folder (**Product → Clean Build Folder**), then Archive again.
  - If Release still fails to bundle, run `npm run bundle:ios` and ensure `ios/.xcode.env.local` points to your Node binary (Xcode uses a minimal PATH).
- **"requires a development team"** — set `APPLE_TEAM_ID` in `.env` and sign into Xcode with your Apple Developer account.
- **"com.naltf.mobile cannot be registered"** — that bundle ID belongs to another Apple team. This project uses **`com.naltf.nasslibrary`** for iOS (Android stays `com.naltf.mobile`).
- **"Your team has no devices"** — connect an iPhone via USB and let Xcode register it, or add a device UDID at [developer.apple.com/account](https://developer.apple.com/account) → Devices. Then archive again.
- **No Apple Distribution certificate** — in Xcode, **Product → Archive** once; Xcode will create the distribution cert and App Store profile automatically on a paid developer account.
- **No distribution certificate** — Xcode creates one automatically when you archive with automatic signing enabled.
- **Build fails after plugin changes** — run `npm run prebuild:ios && npm run pod:ios` again.
- **"The archive did not include a dSYM for the hermes.framework"** — a known Xcode 16+ warning with prebuilt Hermes. This project adds a **Generate Hermes dSYM** build phase via `pod install`. After `npm run prebuild:ios`, run `npm run pod:ios` again, then **Product → Clean Build Folder** and re-archive.
