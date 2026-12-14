#!/usr/bin/env node
/**
 * Build a signed iOS App Store archive and IPA locally (no EAS).
 *
 * Prerequisites:
 * - macOS with Xcode
 * - CocoaPods (`brew install cocoapods`)
 * - Apple Developer account signed into Xcode at least once
 * - Distribution certificate + App Store provisioning profile for com.naltf.mobile
 *
 * Usage (from mobile/):
 *   npm run prebuild:ios          # one-time / after native config changes
 *   APPLE_TEAM_ID=XXXXXXXXXX npm run build:ipa:local
 *
 * Or open Xcode after prebuild:
 *   open ios/*.xcworkspace
 *   Product → Archive → Distribute App → App Store Connect
 */
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const iosDir = path.join(root, "ios");
const buildDir = path.join(root, "build");
const exportOptions = path.join(__dirname, "ios-export-options.plist");

function run(cmd, opts = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit", ...opts });
}

function findWorkspace() {
  const entries = fs.readdirSync(iosDir);
  const workspace = entries.find((name) => name.endsWith(".xcworkspace"));
  if (!workspace) {
    throw new Error(`No .xcworkspace found in ${iosDir}. Run: npm run prebuild:ios`);
  }
  return path.join(iosDir, workspace);
}

function findScheme(workspacePath) {
  const out = execSync(`xcodebuild -list -json -workspace "${workspacePath}"`, {
    encoding: "utf8",
  });
  const json = JSON.parse(out);
  const schemes = json.workspace?.schemes || [];
  if (!schemes.length) {
    throw new Error("No Xcode schemes found. Run prebuild:ios first.");
  }
  const preferred = schemes.find((s) => /nass|library/i.test(s)) || schemes[0];
  return preferred;
}

function loadEnvFile() {
  const envPath = path.join(root, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (key && process.env[key] == null) {
      process.env[key] = value;
    }
  }
}

function ensurePrebuild() {
  if (fs.existsSync(iosDir)) return;
  console.log("ios/ not found — running expo prebuild...");
  run("npx expo prebuild --platform ios --no-install", { cwd: root });
}

function ensurePods() {
  const podfile = path.join(iosDir, "Podfile");
  if (!fs.existsSync(podfile)) {
    throw new Error("Podfile missing. Run: npm run prebuild:ios");
  }
  run("pod install", { cwd: iosDir });
}

function main() {
  loadEnvFile();

  process.env.APP_ENV = process.env.APP_ENV || "production";
  process.env.CI = process.env.CI || "true";

  const teamId = process.env.APPLE_TEAM_ID?.trim();
  if (!teamId) {
    console.error(
      "\nApple signing is required for an App Store IPA.\n" +
        "1. Enroll at https://developer.apple.com/programs/\n" +
        "2. Open Xcode → Settings → Accounts → sign in with your Apple ID\n" +
        "3. Copy your 10-character Team ID from https://developer.apple.com/account\n" +
        "4. Add to mobile/.env:  APPLE_TEAM_ID=XXXXXXXXXX\n" +
        "5. Re-run: npm run build:ipa:local\n\n" +
        "Alternative: open the workspace in Xcode and archive manually:\n" +
        "  open ios/NASSLibrary.xcworkspace\n" +
        "  Product → Archive → Distribute App → App Store Connect\n"
    );
    process.exit(1);
  }

  ensurePrebuild();
  ensurePods();

  const workspace = findWorkspace();
  const scheme = findScheme(workspace);
  const archivePath = path.join(buildDir, `${scheme}.xcarchive`);
  const exportPath = path.join(buildDir, "ipa");

  fs.mkdirSync(buildDir, { recursive: true });
  if (fs.existsSync(archivePath)) {
    fs.rmSync(archivePath, { recursive: true, force: true });
  }
  if (fs.existsSync(exportPath)) {
    fs.rmSync(exportPath, { recursive: true, force: true });
  }

  const signingArgs = teamId
    ? `DEVELOPMENT_TEAM=${teamId} CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates -allowProvisioningDeviceRegistration`
    : "-allowProvisioningUpdates -allowProvisioningDeviceRegistration";

  run(
    [
      "xcodebuild",
      `-workspace "${workspace}"`,
      `-scheme "${scheme}"`,
      "-configuration Release",
      "-destination 'generic/platform=iOS'",
      `-archivePath "${archivePath}"`,
      signingArgs,
      "archive",
    ].join(" "),
    { cwd: root, env: { ...process.env } }
  );

  run(
    [
      "xcodebuild",
      `-exportArchive`,
      `-archivePath "${archivePath}"`,
      `-exportPath "${exportPath}"`,
      `-exportOptionsPlist "${exportOptions}"`,
      teamId ? `DEVELOPMENT_TEAM=${teamId}` : "",
      "-allowProvisioningUpdates",
    ]
      .filter(Boolean)
      .join(" "),
    { cwd: root, env: { ...process.env } }
  );

  const ipaFiles = fs
    .readdirSync(exportPath)
    .filter((name) => name.endsWith(".ipa"));

  console.log("\nBuild complete.");
  console.log(`Archive: ${archivePath}`);
  if (ipaFiles.length) {
    console.log(`IPA:     ${path.join(exportPath, ipaFiles[0])}`);
    console.log("\nUpload with Transporter (Mac App Store) or Xcode Organizer → Distribute App.");
  }
}

main();
