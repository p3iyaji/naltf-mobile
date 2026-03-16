# Deploying Backend and Mobile for Public Testing

This guide covers deploying the **Laravel API** and the **Expo mobile app** so anyone can test from anywhere.

---

## Part 1: Deploy the Laravel API (Backend)

### 1.1 Choose a host

Use any host that supports PHP 8.1+, Composer, and MySQL/PostgreSQL, for example:

- **VPS:** DigitalOcean, Linode, Vultr, AWS EC2 (you configure nginx, PHP, DB)
- **Managed Laravel:** [Laravel Forge](https://forge.laravel.com), [Ploi](https://ploi.io), [Laravel Cloud](https://cloud.laravel.com)
- **PaaS:** Railway, Render, Fly.io (often with a small config file)

You need:

- A **domain or subdomain** for the API (e.g. `api.yourdomain.com`)
- **HTTPS** (required for production; use Let’s Encrypt)
- **MySQL or PostgreSQL** (or the DB provided by your host)

### 1.2 Server setup (typical VPS)

1. Point your domain (e.g. `api.yourdomain.com`) to the server’s IP (A record).
2. Install PHP 8.1+, Composer, nginx (or Apache), and MySQL/PostgreSQL.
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
    fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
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

Set it in **EAS** so every build uses the right URL:

**Option A – EAS Dashboard**

1. Go to [expo.dev](https://expo.dev) → your project.
2. **Environment variables** (or **Secrets**).
3. Add:
   - Name: `EXPO_PUBLIC_API_BASE`
   - Value: `https://api.yourdomain.com/api`
   - Environment: **preview** (and/or **production** if you use that profile).

**Option B – EAS CLI**

```bash
cd mobile
npx eas-cli env:create --name EXPO_PUBLIC_API_BASE --value "https://api.yourdomain.com/api" --environment preview --visibility plain
```

For **production** profile as well:

```bash
npx eas-cli env:create --name EXPO_PUBLIC_API_BASE --value "https://api.yourdomain.com/api" --environment production --visibility plain
```

### 2.2 Build installable binaries

**Android (APK for testing):**

```bash
cd mobile
npm run build:preview:android
```

When the build finishes, EAS gives you a **download link** for the APK. Share this link so testers can install the app.

**iOS (TestFlight or simulator):**

- For **device testing:** use the **production** (or a dedicated) profile and submit to TestFlight, then invite testers.
- For **simulator:** you can use a simulator build and share the IPA for simulator installs.

```bash
cd mobile
npx eas-cli build --platform ios --profile preview
```

Configure signing in EAS (Apple Developer account) for real device installs.

### 2.3 Let anyone test

- **Android:** Share the **APK download link** from the EAS build page. Testers open the link on their phone, download, and install (they may need to allow “Install from unknown sources”).
- **iOS:** Use **TestFlight** (recommended) or Ad Hoc/Enterprise if you have the right accounts.

No one needs to be on the same network; the app talks to your **live API** over the internet.

---

## Checklist

| Step | Backend | Mobile |
|------|---------|--------|
| 1 | Deploy Laravel to a server with HTTPS | — |
| 2 | Set `APP_URL`, `CORS_ORIGINS`, DB, `APP_KEY` | — |
| 3 | Run `migrate`, `config:cache`, `route:cache` | — |
| 4 | — | Set `EXPO_PUBLIC_API_BASE` in EAS to `https://api.yourdomain.com/api` |
| 5 | — | Run `npm run build:preview:android` (and iOS if needed) |
| 6 | — | Share APK link (Android) or TestFlight (iOS) |

After this, anyone can install the app and use it against your live API from anywhere.
