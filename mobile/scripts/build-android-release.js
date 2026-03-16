#!/usr/bin/env node
/**
 * Build Android release APK (embeds JS bundle; works on device without Metro).
 * Run from mobile/: node scripts/build-android-release.js
 * Requires: npm run prebuild:android already run, and ANDROID_HOME set.
 */
const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const androidDir = path.join(root, 'android');
const isWin = process.platform === 'win32';
const gradlew = isWin ? 'gradlew.bat' : './gradlew';

execSync(`${gradlew} assembleRelease`, {
  cwd: androidDir,
  stdio: 'inherit',
});

console.log('\nAPK output: android/app/build/outputs/apk/release/app-release.apk');
