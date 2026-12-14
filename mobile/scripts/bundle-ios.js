#!/usr/bin/env node
/**
 * Embed the production JS bundle for standalone iOS builds (no Metro required).
 * Run before archiving or running a Release build from Xcode.
 *
 * Usage (from mobile/):
 *   npm run bundle:ios
 */
const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const envPath = path.join(root, ".env");

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && process.env[key] == null) process.env[key] = value;
  }
}

process.env.APP_ENV = process.env.APP_ENV || "production";
process.env.CI = "true";

const outDir = path.join(root, "ios", "bundle");
fs.mkdirSync(outDir, { recursive: true });

execSync(
  `npx expo export:embed --platform ios --dev false --bundle-output "${path.join(outDir, "main.jsbundle")}" --assets-dest "${outDir}"`,
  { cwd: root, stdio: "inherit", env: { ...process.env } }
);

console.log(`\nEmbedded bundle: ${path.join(outDir, "main.jsbundle")}`);
console.log("Use Xcode Release scheme (not Debug) to run without Metro.");
