# NALTF Mobile – Build, Test & Deploy

## Prerequisites

- Node.js 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/) and [EAS CLI](https://docs.expo.dev/build/setup/): `npm install -g eas-cli`
- Expo account: `eas login`
- For Android APK: EAS project linked (`eas build:configure` once)

## Environment

1. In the `mobile` folder, copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_BASE` to your API base URL (no trailing slash), e.g.:
    - Local: `http://localhost:8000/api`
    - Android emulator: `http://10.0.2.2:8000/api`
    - Staging/Production: `https://your-api.com/api`

For **EAS Build**, set secrets so builds use the correct API URL:

```bash
# Preview/QA API URL (used by preview profile)
eas secret:create --name EXPO_PUBLIC_API_BASE --value "https://staging-api.example.com/api" --scope project

# Production API URL (used by production profile)
eas secret:create --name EXPO_PUBLIC_API_BASE --value "https://api.example.com/api" --scope project --env production
```

Or set per-profile in `eas.json` under `build.<profile>.env.EXPO_PUBLIC_API_BASE` if you prefer.

## Local development & debugging

- **Start dev server:** `npm start` then choose platform (w for web, a for Android, i for iOS).
- **API URL:** Uses `EXPO_PUBLIC_API_BASE` from `.env`. Reload after changing `.env`.
- **Logs:** Use `logger.debug` / `logger.info` from `@/lib/logger` for dev-only logs; they are no-ops in production.
- **Validation errors:** Login and signup show API validation messages in an alert.

## Build profiles (EAS)

| Profile      | Use case                         | Android output | iOS               |
| ------------ | -------------------------------- | -------------- | ----------------- |
| `preview`    | QA / testers; install on devices | **APK**        | Ad hoc / internal |
| `production` | Store submission                 | AAB            | App Store         |

## Building installable APKs for testing

1. **One-time:** Link the project to EAS (if not already):

    ```bash
    cd mobile
    eas build:configure
    ```

2. **Build Android APK (preview – for test devices):**

    ```bash
    eas build --platform android --profile preview
    ```

3. When the build finishes, EAS shows a link to **download the APK**. Install on devices:
    - Download the APK on the device (or transfer from the build page).
    - Enable “Install from unknown sources” if required.
    - Open the APK and install.

4. **Optional – build for iOS (preview):**  
   Internal distribution build; testers need to be registered (e.g. ad hoc):

    ```bash
    eas build --platform ios --profile preview
    ```

5. **Both platforms:**
    ```bash
    eas build --platform all --profile preview
    ```

Use **production** only when submitting to stores:

```bash
eas build --platform android --profile production
eas build --platform ios --profile production
```

## Security checklist

- **Tokens:** Stored with `expo-secure-store` (keychain/Keystore); never log tokens (use `@/lib/logger` and avoid logging auth payloads).
- **API URL:** Use HTTPS in production; `usesCleartextTraffic` is disabled for production builds.
- **Validation:** Login/register display server validation errors; no sensitive data in error messages.
- **Secrets:** Do not commit `.env`; use EAS secrets for build-time env vars.

## Testing on physical devices

1. Build an APK with the **preview** profile (see above).
2. Set `EXPO_PUBLIC_API_BASE` in EAS secrets (or in the build profile) to an URL reachable from the device (e.g. your staging API with HTTPS or a tunnel like ngrok for HTTP).
3. Install the APK and run through login, signup, and main flows.
4. For iOS, use the generated link from EAS to install the build (ad hoc/internal); ensure device UDIDs are registered in your Apple Developer account if required.

## Troubleshooting

- **“Cannot connect to API” on device:**  
  Use a URL the device can reach (not `localhost`). For Android emulator use `http://10.0.2.2:8000/api`; for physical devices use your machine’s LAN IP or a deployed API.

- **Build fails on EAS:**  
  Check `eas.json` and that `EXPO_PUBLIC_API_BASE` (or other env) is set in EAS secrets or profile `env` if the app needs it at build time.

- **Login/signup errors not shown:**  
  Ensure the API returns validation errors in the expected format (e.g. `errors` object or `message`); the app shows the first validation message or `message` in an alert.

- **Admin path to manage ads events and lib_registrations**  
  http://10.188.195.86:8000/api
  ADMIN_EMAIL=admin@example.com
  ADMIN_PASSWORD=password
  ADMIN_NAME=Admin
