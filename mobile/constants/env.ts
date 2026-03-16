import { Platform } from "react-native";

/**
 * API and app configuration.
 * Set EXPO_PUBLIC_API_BASE in .env or app.config.js for different environments.
 * - Android emulator: we auto-replace localhost with 10.0.2.2 (host loopback) so the emulator can reach your dev server.
 * - Physical Android device: set EXPO_PUBLIC_API_BASE to your machine's LAN IP (e.g. http://192.168.1.x:8000/api).
 * - EAS builds: set EXPO_PUBLIC_API_BASE in eas.json env or EAS dashboard.
 */
const envBase = process.env.EXPO_PUBLIC_API_BASE ?? "https://mobileapi.realpayglobal.co.uk/api";
// On Android, localhost is the device/emulator; use 10.0.2.2 so the emulator reaches the host machine.
const API_BASE =
  Platform.OS === "android" &&
  (envBase.includes("localhost") || envBase.includes("127.0.0.1"))
    ? envBase.replace(/localhost|127\.0\.0\.1/g, "10.0.2.2")
    : envBase;

export const config = {
  apiBaseUrl: API_BASE.replace(/\/$/, ""),
  apiVersion: "v1",
} as const;

export const getApiUrl = (path: string) =>
  `${config.apiBaseUrl}/${config.apiVersion}${path.startsWith("/") ? path : `/${path}`}`;

/** API base URL without /api path (for assets like /storage/...). */
const apiOrigin =
  typeof config.apiBaseUrl === "string" && config.apiBaseUrl.includes("/api")
    ? config.apiBaseUrl.replace(/\/api\/?.*$/, "")
    : config.apiBaseUrl;

/**
 * Resolve image URL from API. If the API returns a relative path (e.g. /storage/news/x.jpg),
 * prepends the API origin so images load on devices outside your network (EAS builds).
 */
export function getImageUrl(uri: string | null | undefined): string | null {
  if (uri == null || uri === "") return null;
  if (uri.startsWith("http://") || uri.startsWith("https://")) return uri;
  const path = uri.startsWith("/") ? uri : `/${uri}`;
  return `${apiOrigin}${path}`;
}
