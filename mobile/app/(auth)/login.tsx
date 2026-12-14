import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, Link } from "expo-router";
import { authApi } from "@/lib/api/endpoints";
import { setToken, setStoredUser } from "@/store/auth";
import { useAuthStore } from "@/store/useAuthStore";
import { ApiError, getValidationMessage } from "@/lib/api/client";
import { theme } from "@/constants/theme";
import type { ApiResponse, AuthData, User } from "@/types/api";

function pickLoginSession(res: ApiResponse<AuthData>): { token: string; user: User } | null {
  const raw = res.data;
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const ext = raw as AuthData & { access_token?: string };
  const token =
    typeof ext.token === "string" && ext.token.trim() !== ""
      ? ext.token.trim()
      : typeof ext.access_token === "string" && ext.access_token.trim() !== ""
        ? ext.access_token.trim()
        : "";
  const user = ext.user;
  if (!token || !user || typeof user !== "object") {
    return null;
  }
  return { token, user };
}

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setUser = useAuthStore((s) => s.setUser);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Error", "Please enter email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.login(email.trim(), password);
      const session = pickLoginSession(res);
      if (session) {
        try {
          await setToken(session.token);
          await setStoredUser(session.user);
        } catch (storageError) {
          const msg = storageError instanceof Error ? storageError.message : "Storage failed";
          Alert.alert(
            "Could not save session",
            `Your sign-in worked, but saving credentials on this device failed: ${msg}. Try again or use the web app.`
          );
          setLoading(false);
          return;
        }
        setUser(session.user);
        router.replace("/(tabs)");
      } else {
        const apiOk = res.status === true || res.success === true;
        if (apiOk) {
          Alert.alert(
            "Could not complete sign-in",
            "The server responded without a usable token or profile. Please try again, or contact support if this continues."
          );
        } else {
          Alert.alert("Sign-in failed", res.message ?? "Login failed.");
        }
      }
    } catch (e) {
      const fallback =
        e instanceof Error && e.message
          ? e.message
          : "Login failed.";
      const msg = getValidationMessage(e, fallback);
      const hint =
        msg.toLowerCase().includes("network") || msg.toLowerCase().includes("fetch")
          ? " On Android, ensure the API URL is reachable (not localhost) and that HTTP is allowed for this build."
          : "";
      Alert.alert("Sign-in failed", msg + hint);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: 48 + insets.top, paddingBottom: 48 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <View style={styles.headerContainer}>
            <Image
              source={require("@/assets/app-logo-display.png")}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.subtitle}>Sign in to your account</Text>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={theme.placeholder}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={theme.placeholder}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!loading}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.primaryContrast} />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <Link href="/(auth)/register" asChild>
            <TouchableOpacity style={styles.link} disabled={loading}>
              <Text style={styles.linkText}>
                Don't have an account? <Text style={styles.linkHighlight}>Sign up</Text>
              </Text>
            </TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    paddingVertical: 48,
    alignItems: "center",
  },
  inner: {
    maxWidth: 400,
    width: "100%",
    alignSelf: "center",
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  logo: {
    width: 160,
    height: 160,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: theme.text,
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: theme.textMuted,
    textAlign: "center",
  },
  input: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.border,
  },
  button: {
    backgroundColor: theme.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: theme.primaryContrast,
    fontSize: 16,
    fontWeight: "600",
  },
  link: {
    marginTop: 24,
    alignItems: "center",
  },
  linkText: {
    color: theme.textMuted,
    fontSize: 14,
    textAlign: "center",
  },
  linkHighlight: {
    color: theme.primary,
    fontWeight: "600",
  },
});
