#!/usr/bin/env node
/**
 * Start Metro for a physical iOS device (Xcode Debug runs).
 * Sets REACT_NATIVE_PACKAGER_HOSTNAME to this Mac's LAN IP.
 */
const { execSync } = require("child_process");
const os = require("os");

function lanIp() {
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const iface of ifaces || []) {
      if (iface.family === "IPv4" && !iface.internal) return iface.address;
    }
  }
  try {
    return execSync("ipconfig getifaddr en0", { encoding: "utf8" }).trim();
  } catch {
    return "127.0.0.1";
  }
}

const ip = lanIp();
console.log(`Metro for device: http://${ip}:8081`);
console.log("Keep this running, then press Run in Xcode (Debug scheme).\n");

execSync("npx expo start", {
  stdio: "inherit",
  env: { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: ip },
});
