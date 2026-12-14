[# Deploying Backend and Mobile for Public Testing

This guide covers deploying the **Laravel API** and the **Expo mobile app** so anyone can test from anywhere.

The current upgrade is **PHP 8.5**, **Laravel 13**, and **Expo SDK 58** (React Native 0.88). The live API URL, upstream services, package name, and bundle ID stay the same. Deploy the API first. Ship new store binaries only after that API is answering on PHP 8.5.

Leave these values unchanged on the server and in the app:

| Connection | Value |
| --- | --- |
| Live API used by the stores | `https://naltf.com/mobile/public/api` |
| NASS library | `https://nasslibrary.com/api` |
| WordPress | `https://naltf.gov.ng/wp-json/wp/v2` |
| Bill tracker | `https://billtracker.naltf.gov.ng/api/v1` |
| Physical library catalog | `http://197.234.48.242:4000` |
| Android package | `com.naltf.mobile` |
| iOS bundle ID | `com.naltf.nasslibrary` |
| EAS project | `673f1618-4baa-4d65-97ae-445590225377` |

Do not run `php artisan key:generate` on the live server. Do not create a new Play upload key or a new Apple distribution certificate. Updates must be signed with the keys already registered for those store apps.

---

## Part 0: Test this upgrade locally

### 0.1 API on Laravel Herd

This repo lives in Herd as `nassmobileapi.test`. The site is isolated to PHP 8.5. The shell `php` command may still be an older Herd binary, so run Artisan through Herd from the project root.

```bash
cd /Users/pauliyaji/Herd/nassmobileapi
herd isolate 8.5
herd php -v
```

`herd php -v` must print PHP 8.5. Install **8.5.12 or newer** in Herd before you treat the machine as ready for production. 8.5.12 fixes two critical PHP vulnerabilities. Herd may still be on 8.5.8 until you update the Herd app.

Install dependencies and confirm the framework:

```bash
herd composer install
herd php artisan about --only=environment
herd php artisan test
```

`artisan about` should show Laravel 13 and PHP 8.5. The test suite uses an in-memory database and does not call the live API.

Open the local site and the health route:

- `http://nassmobileapi.test`
- `http://nassmobileapi.test/up` should return a healthy response
- `http://nassmobileapi.test/admin/login` should show the admin login page

Do not change `APP_URL`, `APP_KEY`, or the database credentials in `.env` for this check. `APP_URL` can keep pointing at `https://naltf.com/mobile/public/api` while you exercise the code on `nassmobileapi.test`.

Optional smoke test against the real upstream services, using the local code:

```bash
curl -sS -o /dev/null -w "%{http_code}\n" http://nassmobileapi.test/api/v1/faqs
curl -sS -o /dev/null -w "%{http_code}\n" http://nassmobileapi.test/api/v1/upcoming-events
curl -sS -o /dev/null -w "%{http_code}\n" "http://nassmobileapi.test/api/v1/wordpress/news"
```

A `200` means the local Laravel 13 app reached that upstream. A `500` means the local app failed. Do not “fix” a failure by changing those service URLs.

This upgrade does not add a database migration. `herd php artisan migrate` is safe on the local database, and it should report that nothing is pending.

### 0.2 Android app in Android Studio

Do not use Expo Go and do not scan the QR code from `npm start`. That session only loads a generic Expo client. This app is the native project in `mobile/android`, and Android Studio is what installs it.

Stop that Metro process first (Ctrl+C in the terminal running `npm start`).

Node.js 22.13 or newer is required for the JavaScript bundle. Confirm with `node -v`, then:

```bash
cd mobile
npm install
npx tsc --noEmit
```

`tsc` should finish with no errors.

Open Android Studio and use **File → Open**. Choose the `mobile/android` folder, not the repository root and not `mobile`. Let Gradle sync finish. Android Studio writes `mobile/android/local.properties` with your SDK path. Use JDK 17.

The API address is read from `mobile/.env` when the bundle is built:

- Live API, leave it as `EXPO_PUBLIC_API_BASE=https://naltf.com/mobile/public/api`
- Local Herd API, change only that uncommitted file to `EXPO_PUBLIC_API_BASE=http://10.0.2.2:8000/api` for an emulator, or to your machine’s LAN IP for a phone

Do not commit a temporary local URL. A phone cannot resolve `nassmobileapi.test`.

Run it:

1. In Device Manager, start an emulator, or plug in a phone with USB debugging on.
2. Select the `app` configuration.
3. Press **Run**.

That installs `com.naltf.mobile` as a debug build. A debug build still expects a packager on port 8081, which Android Studio starts for the native app. It is not Expo Go. If a phone shows the Expo Go screen, you opened the wrong app.

For a build that does not need a packager at all, use Android Studio **Build → Generate Signed App Bundle / APK → APK → release**. The release signing config is already in `mobile/android/app/build.gradle` and uses `mobile/android/app/nass-release-key.keystore`. Do not create a new keystore. The APK is `mobile/android/app/build/outputs/apk/release/app-release.apk`. Install that file on the phone.

Same release APK from a terminal, after Android Studio has created `local.properties`:

```bash
cd mobile
npm run build:apk:local
```

Walk through login, a library resource, news, one bill, and the physical-library list before you upload anything to Play.

iOS is not built from Android Studio. On this Mac that archive is still Xcode, after `cd mobile && npm run pod:ios`. SDK 58 needs Xcode 26. Do not run `expo prebuild --clean`. That deletes `mobile/android` and the copy of the Play upload key inside it. The spare copy is `mobile/credentials/nass-release-key.keystore`.

---

## Part 0b: Deploy this upgrade to the live server and the stores

Do the API during a short maintenance window. The apps already installed from the stores keep calling the same routes, so they stay up while PHP is switched. Ship new Play and App Store binaries only after the checks below pass.

### API

1. On the server, install PHP **8.5.12 or newer** and the extensions you already use (`mbstring`, `xml`, `curl`, `mysql`, `tokenizer`, `bcmath`, `zip`). Leave the current PHP pool running until the new code is on disk.
2. Back up the database and the live `.env`.
3. Deploy this code. Do not copy `.env.example` over the live `.env`, and do not rotate `APP_KEY`.
4. From the app directory, with the PHP 8.5 binary:

```bash
cd /var/www/nass-api   # your live path
php8.5 $(command -v composer) install --no-dev --optimize-autoloader
php8.5 artisan migrate --force
php8.5 artisan config:cache
php8.5 artisan route:cache
php8.5 artisan queue:restart
```

`migrate --force` should do nothing new. It is still the right command so a missed migration cannot sit unnoticed.

5. Point nginx at PHP 8.5 and reload:

```nginx
fastcgi_pass unix:/var/run/php/php8.5-fpm.sock;
```

```bash
sudo systemctl reload php8.5-fpm
sudo systemctl reload nginx
```

6. Confirm the public API before you close the window:

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://naltf.com/mobile/public/up
curl -sS -o /dev/null -w "%{http_code}\n" https://naltf.com/mobile/public/api/v1/faqs
curl -sS -o /dev/null -w "%{http_code}\n" https://naltf.com/mobile/public/api/v1/upcoming-events
```

Then sign in with a real account from the current store build, open one resource, one news item, and one bill. Admin login at the existing `/admin/login` URL should still accept the current session cookie name. Session serialization was left on `php` so those admin sessions are not wiped.

If the API is unhealthy, point nginx back at the previous PHP socket and reload. The previous release’s `vendor` directory must still be available to roll back the code.

### Store apps

The installed apps do not update themselves. After the API is healthy, build new binaries and submit them as an update, not as a new app. Android is built in Android Studio. Do not send this Android build through Expo.

1. In `mobile/app.json` and `mobile/android/app/build.gradle`, for the upload you are about to make, set the user-facing version to `1.0.8` and `versionCode` to `10`. Play rejects an upload whose version code is still `9`. Keep `applicationId` as `com.naltf.mobile`.
2. In `mobile/.env`, `EXPO_PUBLIC_API_BASE` must be `https://naltf.com/mobile/public/api` before you build. The release bundle bakes that value in.
3. Open `mobile/android` in Android Studio. **Build → Generate Signed App Bundle / APK → Android App Bundle → release**. Choose the existing `nass-release-key.keystore` (alias `nass-release`). Do not let Android Studio create a new key.

The file to upload is `mobile/android/app/build/outputs/bundle/release/app-release.aab`.

The same bundle from a terminal:

```bash
cd mobile/android
./gradlew bundleRelease
```

4. In Play Console, open the existing app and create a release under **Testing → Internal testing**. Upload `app-release.aab`. Install that build and repeat login, library, news, bills, and the physical-library list against the live API.
5. Promote to production only after that pass.

iOS stays on the existing App Store app `com.naltf.nasslibrary`. Archive it in Xcode from `mobile/ios` and send that build to TestFlight. Bump `ios.buildNumber` in `mobile/app.json` to `4` for that upload.

---

## Part 1: Deploy the Laravel API (Backend)

Part 1 is the first-time server setup. For the server that is already live, use **Part 0b** instead of generating a new `APP_KEY`.

### 1.1 Choose a host

Use any host that supports PHP 8.5, Composer, and MySQL/PostgreSQL, for example:

- **VPS:** DigitalOcean, Linode, Vultr, AWS EC2 (you configure nginx, PHP, DB)
- **Managed Laravel:** [Laravel Forge](https://forge.laravel.com), [Ploi](https://ploi.io), [Laravel Cloud](https://cloud.laravel.com)
- **PaaS:** Railway, Render, Fly.io (often with a small config file)

You need:

- A **domain or subdomain** for the API (e.g. `api.yourdomain.com`)
- **HTTPS** (required for production; use Let’s Encrypt)
- **MySQL or PostgreSQL** (or the DB provided by your host)

### 1.2 Server setup (typical VPS)

1. Point your domain (e.g. `api.yourdomain.com`) to the server’s IP (A record).
2. Install PHP 8.5 (8.5.12 or newer), Composer, nginx (or Apache), and MySQL/PostgreSQL.
3. Create a database and user for the app.
4. Clone the repo (or upload the code) into a directory, e.g. `/var/www/nass-api`.

### 1.3 Backend environment variables

On the server, create or edit `.env` from `.env.example` and set at least:

```env
APP_NAME="Nass API"
APP_ENV=production
APP_KEY=base64:xxxx   # run: php artisan key:generate
APP_DEBUG=false
APP_URL=https://api.yourdomain.com

# Database (use your real credentials)
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=your_db
DB_USERNAME=your_user
DB_PASSWORD=your_password

# CORS: allow your frontend/mobile origins (comma-separated if multiple)
# Use * only for public APIs; for token-based APIs you can list exact origins.
CORS_ORIGINS=*

# Sanctum: add your API domain so cookie-based auth works if you use it
SANCTUM_STATEFUL_DOMAINS=api.yourdomain.com
```

- **APP_URL** must be the full public URL of the API (with `https://`).
- **CORS_ORIGINS**: for a mobile app using bearer tokens, `*` is common; for web you can set e.g. `https://app.yourdomain.com`.
- **SANCTUM_STATEFUL_DOMAINS**: set to your API domain if you use cookie-based Sanctum; mobile typically uses tokens only.

### 1.4 Deploy steps on the server

First-time setup only. On a server that already has a live `.env`, follow Part 0b and skip `key:generate`.

```bash
cd /var/www/nass-api   # or your path

composer install --no-dev --optimize-autoloader
cp .env.example .env
# Edit .env as above, then:
php artisan key:generate
php artisan migrate --force
php artisan config:cache
php artisan route:cache
```

Configure the web server so the document root is `public` and all requests go to `public/index.php`. For nginx, a typical snippet:

```nginx
root /var/www/nass-api/public;
index index.php;
location / {
    try_files $uri $uri/ /index.php?$query_string;
}
location ~ \.php$ {
    fastcgi_pass unix:/var/run/php/php8.5-fpm.sock;
    fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
    include fastcgi_params;
}
```

Enable HTTPS (e.g. Certbot for Let’s Encrypt). After that, the API should be reachable at `https://api.yourdomain.com`.

### 1.5 Verify the API

- Open: `https://api.yourdomain.com/api/v1/...` (any public route).
- Test login from Postman/curl using the same URL; you should get a token and 200 responses.

---

## Part 2: Build and distribute the mobile app (public testing)

The app is **built with your live API URL** and then **distributed** via a link or stores. There is no separate “mobile server” to deploy.

### 2.1 Set the production API URL

The app reads the API base at **build time** from `EXPO_PUBLIC_API_BASE`. Use your **live API URL** (with `https` and no trailing slash, but the app adds `/api`; your backend serves the API under `/api`).

**Example:** If your API is `https://api.yourdomain.com`, the base should be:

```text
https://api.yourdomain.com/api
```

Put that value in `mobile/.env` as `EXPO_PUBLIC_API_BASE` before you build. Android Studio bakes it into the release APK. The live app uses `https://naltf.com/mobile/public/api`.

### 2.2 Build installable binaries

**Android (Android Studio):**

Open `mobile/android`, then **Build → Generate Signed App Bundle / APK → APK → release**, using the existing `nass-release` keystore. Or:

```bash
cd mobile
npm run build:apk:local
```

The APK is `mobile/android/app/build/outputs/apk/release/app-release.apk`.

**iOS (Xcode):**

Open `mobile/ios/NASSLibrary.xcworkspace` in Xcode, select the real device or a simulator, and run. For testers, **Product → Archive** and upload to TestFlight. Sign with the Apple team already used for `com.naltf.nasslibrary`.

### 2.3 Let anyone test

- **Android:** Send the release APK. Testers install it (they may need to allow install from that source).
- **iOS:** Use **TestFlight**.

No one needs to be on the same network; the app talks to your **live API** over the internet.

---

## Part 3: Publish the Android app to Google Play

The Play Store requires an **AAB** (Android App Bundle), not the testing APK. Build that bundle in Android Studio from `mobile/android`. Upload it yourself in Play Console.

App identity (from `mobile/app.json`):

- **App name:** `NASS Library`
- **Package name:** `com.naltf.mobile` (must match exactly in Play Console)

### 3.1 One-time Google Play setup

1. Create a [Google Play Developer account](https://play.google.com/console/signup) (one-time $25 fee).
2. In Play Console, **Create app**:
    - App name: `NASS Library`
    - Default language, app/game, free/paid.
3. Prepare the **store listing** and **App content** (can be saved as drafts before first upload):
    - Short and full description
    - App icon (512×512 PNG)
    - Feature graphic (1024×500)
    - At least 2 phone screenshots
    - **Privacy policy URL** (a public web URL — the in-app policy screen is not enough on its own)
    - Content rating questionnaire
    - Target audience & Data safety form

### 3.2 Set the API URL before the Android Studio build

The release bundle reads `EXPO_PUBLIC_API_BASE` from `mobile/.env` at build time. For the live app that value is:

```text
https://naltf.com/mobile/public/api
```

`EXPO_PUBLIC_PHYSICAL_LIBRARY_BASE` stays `http://197.234.48.242:4000` while that catalog is served over HTTP.

### 3.3 Bump the version

In both `mobile/app.json` and `mobile/android/app/build.gradle`:

- `version` / `versionName` — user-facing version (the next upload is `1.0.8`).
- `android.versionCode` / `versionCode` — integer that **must increase on every upload** (the next upload is `10`). Play rejects duplicate version codes.

### 3.4 Build the release AAB in Android Studio

1. **File → Open** and choose `mobile/android`.
2. **Build → Generate Signed App Bundle / APK**.
3. Choose **Android App Bundle** and the **release** build type.
4. Select the existing keystore `mobile/android/app/nass-release-key.keystore`, alias `nass-release`. Do not create a new key.

Or from a terminal, after Android Studio has written `local.properties`:

```bash
cd mobile/android
./gradlew bundleRelease
```

The file to upload is `mobile/android/app/build/outputs/bundle/release/app-release.aab`.

### 3.5 Upload to Play Console

In Play Console create a new release under **Testing → Internal testing** (or Production) and upload `app-release.aab`. There is no Expo submit step.

### 3.7 Release and roll out

1. Start with **Internal testing** to validate the build quickly; add tester emails.
2. Make sure all **Policy** and **App content** sections are complete (green).
3. Submit for review, then promote **Internal → Closed → Open → Production** as you gain confidence.

First production review can take from a few hours to several days.

### Gotchas

- Use the **production AAB** for Play, not the preview APK.
- Production API must be public **HTTPS**. `localhost` will not work on a phone that is not attached to your dev machine.
- The physical-library catalog is still HTTP on `197.234.48.242`. Production builds keep that exception. Do not remove it while that host is HTTP.
- `android.versionCode` must always increase.
- A **public** privacy policy URL is required by Play.

---

## Checklist

### This PHP 8.5 / Laravel 13 / SDK 58 upgrade

| Step | API | Mobile |
| --- | --- | --- |
| 1 | `herd php artisan test` and open `http://nassmobileapi.test/up` | `cd mobile && npm install && npx tsc --noEmit` |
| 2 | Install PHP 8.5.12+ on the live server, deploy code, `composer install --no-dev` | Leave API URL, package name, and bundle ID unchanged |
| 3 | Switch nginx to `php8.5-fpm`, then `config:cache`, `route:cache`, `queue:restart` | Bump to `1.0.8` / versionCode `10` / iOS build `4` only for the store upload |
| 4 | `curl` the live `/up`, faqs, and upcoming-events routes | Android Studio signed AAB to Play internal testing; Xcode archive to TestFlight |
| 5 | Sign in with the current store app | Promote the new binaries after that pass |

### First-time public testing

| Step | Backend                                      | Mobile                                                                |
| ---- | -------------------------------------------- | --------------------------------------------------------------------- |
| 1    | Deploy Laravel to a server with HTTPS        | —                                                                     |
| 2    | Set `APP_URL`, `CORS_ORIGINS`, DB, `APP_KEY` | —                                                                     |
| 3    | Run `migrate`, `config:cache`, `route:cache` | —                                                                     |
| 4    | —                                            | Set `EXPO_PUBLIC_API_BASE` in `mobile/.env` to the live API           |
| 5    | —                                            | Android Studio release APK (`npm run build:apk:local`)                |
| 6    | —                                            | Install that APK, or use TestFlight for iOS                           |

After this, anyone can install the app and use it against your live API from anywhere.

### Google Play release checklist

| Step | Action                                                                       |
| ---- | ---------------------------------------------------------------------------- |
| 1    | Google Play Developer account created                                        |
| 2    | App created in Play Console with package `com.naltf.mobile`                  |
| 3    | Laravel API live on HTTPS                                                    |
| 4    | `EXPO_PUBLIC_API_BASE` in `mobile/.env` is the live HTTPS API                |
| 5    | `versionName` and `versionCode` bumped in `app.json` and `build.gradle`      |
| 6    | Android Studio `bundleRelease` AAB signed with the existing Play upload key  |
| 7    | `app-release.aab` uploaded manually in Play Console                          |
| 8    | Store listing, public privacy policy URL, content rating, data safety done   |
| 9    | Release submitted via Internal testing, then promoted toward Production      |
