import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type { User } from "@/types/api";

const TOKEN_KEY = "nass_auth_token";
const USER_KEY = "nass_auth_user";

/** Try SecureStore; on Android it can fail (e.g. key invalidated, biometric not configured). Fall back to AsyncStorage so login still works. */
async function secureSet(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    if (Platform.OS === "android") {
      await AsyncStorage.setItem(key, value);
    } else {
      throw new Error("SECURE_STORE_FAILED");
    }
  }
}

async function secureGet(key: string): Promise<string | null> {
  try {
    const out = await SecureStore.getItemAsync(key);
    if (out != null) return out;
  } catch {
    // SecureStore failed (common on some Android devices)
  }
  if (Platform.OS === "android") {
    return AsyncStorage.getItem(key);
  }
  return null;
}

async function secureDelete(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // ignore
  }
  if (Platform.OS === "android") {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

export async function getToken(): Promise<string | null> {
  return secureGet(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await secureSet(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await secureDelete(TOKEN_KEY);
  await secureDelete(USER_KEY);
}

export async function getStoredUser(): Promise<User | null> {
  const raw = await secureGet(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export async function setStoredUser(user: User | null): Promise<void> {
  if (user) {
    try {
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    } catch {
      if (Platform.OS === "android") {
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        throw new Error("SECURE_STORE_FAILED");
      }
    }
  } else {
    await secureDelete(USER_KEY);
  }
}
