import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
} from "react-native";

function confirmLogout(message: string): Promise<boolean> {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return Promise.resolve(window.confirm(message));
  }
  return new Promise((resolve) => {
    Alert.alert("Log out", message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: "Log out", style: "destructive", onPress: () => resolve(true) },
    ]);
  });
}
import { useRouter } from "expo-router";
import { useAuthStore } from "@/store/useAuthStore";
import { getToken } from "@/store/auth";
import { authApi } from "@/lib/api/endpoints";
import { setStoredUser } from "@/store/auth";
import { ApiError, getValidationMessage } from "@/lib/api/client";
import { theme } from "@/constants/theme";
import { getScrollContainerStyle } from "@/constants/screen";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadProfile = async () => {
    const token = await getToken();
    if (!token) {
      setLoadingProfile(false);
      return;
    }
    try {
      const res = await authApi.getProfile();
      const u = res.data;
      if (u) {
        setUser(u);
        setName(u.name);
        setEmail(u.email);
      }
    } catch {
      // keep store state
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
    loadProfile();
  }, []);

  const handleSave = async () => {
    const token = await getToken();
    if (!token) {
      Alert.alert("Sign in required", "Sign in to update your profile.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      Alert.alert("Error", "New passwords do not match.");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const body: { name?: string; email?: string; current_password?: string; password?: string; password_confirmation?: string } = {
        name: name.trim(),
        email: email.trim(),
      };
      if (newPassword) {
        body.current_password = currentPassword;
        body.password = newPassword;
        body.password_confirmation = confirmPassword;
      }
      const res = await authApi.updateProfile(body);
      if (res.data) {
        setUser(res.data);
        await setStoredUser(res.data);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        Alert.alert("Success", "Profile updated.");
      }
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Update failed.";
      Alert.alert("Error", msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const ok = await confirmLogout("Are you sure you want to log out?");
    if (!ok) return;
    try {
      await authApi.logout();
    } catch {
      // ignore
    }
    await logout();
    router.replace("/(auth)/login");
  };

  const closeDeleteModal = () => {
    if (deletingAccount) return;
    setDeleteModalVisible(false);
    setDeletePassword("");
    setDeleteConfirmation("");
  };

  const handleDeleteAccount = async () => {
    if (deletingAccount) return;
    if (!deletePassword) {
      Alert.alert("Password required", "Enter your current password to confirm your identity.");
      return;
    }
    if (deleteConfirmation !== "DELETE") {
      Alert.alert("Confirmation required", 'Type "DELETE" exactly to confirm permanent deletion.');
      return;
    }

    setDeletingAccount(true);
    try {
      await authApi.deleteAccount(deletePassword);
      await logout();
      setDeleteModalVisible(false);
      setDeletePassword("");
      setDeleteConfirmation("");
      router.replace("/(auth)/login");
      Alert.alert(
        "Account Deleted",
        "Your account and associated personal data were permanently deleted."
      );
    } catch (error) {
      const fallback =
        error instanceof Error && error.message
          ? error.message
          : "Account deletion could not be completed. Please try again.";
      const message = getValidationMessage(error, fallback);

      if (error instanceof ApiError && error.status === 401) {
        Alert.alert(
          "Sign in again",
          "Your session has expired. Sign in again, then return to Profile to delete your account."
        );
      } else if (error instanceof ApiError && error.status === 422) {
        Alert.alert("Could not verify password", message);
      } else if (message.toLowerCase().includes("network") || message.toLowerCase().includes("fetch")) {
        Alert.alert(
          "Network error",
          "Check your internet connection. Your account was not deleted; please try again."
        );
      } else {
        Alert.alert("Account deletion failed", message);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const isSignedIn = !!user;
  const canDeleteAccount =
    deletePassword.length > 0 && deleteConfirmation === "DELETE" && !deletingAccount;

  if (loadingProfile && !user) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView style={[{ flex: 1 }, getScrollContainerStyle()]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!isSignedIn ? (
          <>
            <Text style={styles.title}>Profile</Text>
            <Text style={styles.subtitle}>Sign in to view and edit your profile.</Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.replace("/(auth)/login")}
            >
              <Text style={styles.primaryButtonText}>Sign in</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.replace("/(auth)/register")}
            >
              <Text style={styles.secondaryButtonText}>Create account</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.title}>Profile</Text>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Name"
              placeholderTextColor={theme.placeholder}
              editable={!loading}
            />
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={theme.placeholder}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!loading}
            />
            <Text style={styles.sectionTitle}>Change password (optional)</Text>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Current password"
              placeholderTextColor={theme.placeholder}
              secureTextEntry
              editable={!loading}
            />
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="New password"
              placeholderTextColor={theme.placeholder}
              secureTextEntry
              editable={!loading}
            />
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm new password"
              placeholderTextColor={theme.placeholder}
              secureTextEntry
              editable={!loading}
            />
            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.buttonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>Save changes</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              disabled={loading || deletingAccount}
            >
              <Text style={styles.logoutButtonText}>Log out</Text>
            </TouchableOpacity>
            <View style={styles.dangerZone}>
              <Text style={styles.dangerTitle}>Account</Text>
              <Text style={styles.dangerDescription}>
                Permanently delete your account and associated personal data.
              </Text>
              <TouchableOpacity
                style={styles.deleteAccountButton}
                onPress={() => setDeleteModalVisible(true)}
                disabled={loading || deletingAccount}
                accessibilityRole="button"
                accessibilityLabel="Delete Account"
              >
                <Text style={styles.deleteAccountButtonText}>Delete Account</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
      <Modal
        visible={deleteModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        transparent={Platform.OS === "android"}
        onRequestClose={closeDeleteModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <ScrollView
            contentContainerStyle={styles.modalContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.modalTitle}>Permanently delete account?</Text>
            <Text style={styles.modalWarning}>
              This action is permanent and cannot be undone.
            </Text>
            <Text style={styles.modalBody}>Deleting your account removes:</Text>
            <Text style={styles.dataItem}>• Your account and profile information</Text>
            <Text style={styles.dataItem}>• Your saved reading list and active sessions</Text>
            <Text style={styles.dataItem}>• Event and library visit registrations linked to your account</Text>
            <Text style={styles.dataItem}>• Uploaded identification documents linked to those registrations</Text>

            <Text style={styles.modalLabel}>Current password</Text>
            <TextInput
              style={styles.input}
              value={deletePassword}
              onChangeText={setDeletePassword}
              placeholder="Enter your current password"
              placeholderTextColor={theme.placeholder}
              secureTextEntry
              autoCapitalize="none"
              editable={!deletingAccount}
            />
            <Text style={styles.modalLabel}>Type DELETE to confirm</Text>
            <TextInput
              style={styles.input}
              value={deleteConfirmation}
              onChangeText={setDeleteConfirmation}
              placeholder="DELETE"
              placeholderTextColor={theme.placeholder}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!deletingAccount}
            />

            <TouchableOpacity
              style={[
                styles.permanentDeleteButton,
                !canDeleteAccount && styles.buttonDisabled,
              ]}
              onPress={handleDeleteAccount}
              disabled={!canDeleteAccount}
              accessibilityRole="button"
            >
              {deletingAccount ? (
                <ActivityIndicator color={theme.primaryContrast} />
              ) : (
                <Text style={styles.permanentDeleteButtonText}>
                  Delete Account Permanently
                </Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelDeleteButton}
              onPress={closeDeleteModal}
              disabled={deletingAccount}
              accessibilityRole="button"
            >
              <Text style={styles.cancelDeleteButtonText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: 20, paddingBottom: 40 },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.background,
  },
  title: { fontSize: 24, fontWeight: "700", color: theme.text, marginBottom: 8 },
  subtitle: { fontSize: 14, color: theme.textMuted, marginBottom: 24 },
  label: { fontSize: 13, color: theme.textMuted, marginBottom: 6, marginTop: 12 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.textMuted,
    marginTop: 20,
    marginBottom: 8,
  },
  input: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: theme.text,
    borderWidth: 1,
    borderColor: theme.border,
  },
  primaryButton: {
    backgroundColor: theme.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  primaryButtonText: { color: theme.primaryContrast, fontSize: 16, fontWeight: "600" },
  secondaryButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },
  secondaryButtonText: { color: theme.primary, fontSize: 16, fontWeight: "600" },
  buttonDisabled: { opacity: 0.7 },
  logoutButton: {
    marginTop: 24,
    padding: 16,
    alignItems: "center",
  },
  logoutButtonText: { color: theme.destructive, fontSize: 16 },
  dangerZone: {
    marginTop: 28,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  dangerTitle: {
    color: theme.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  dangerDescription: {
    color: theme.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  deleteAccountButton: {
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.destructive,
    padding: 15,
    alignItems: "center",
  },
  deleteAccountButtonText: {
    color: theme.destructive,
    fontSize: 16,
    fontWeight: "600",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: Platform.OS === "android" ? "rgba(0, 0, 0, 0.45)" : theme.background,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: theme.background,
    padding: 24,
    paddingTop: 36,
    paddingBottom: 40,
    minHeight: Platform.OS === "android" ? "85%" : "100%",
  },
  modalTitle: {
    color: theme.text,
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 10,
  },
  modalWarning: {
    color: theme.destructive,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
    marginBottom: 14,
  },
  modalBody: {
    color: theme.text,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 6,
  },
  dataItem: {
    color: theme.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 3,
  },
  modalLabel: {
    color: theme.text,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 18,
    marginBottom: 7,
  },
  permanentDeleteButton: {
    backgroundColor: theme.destructive,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  permanentDeleteButtonText: {
    color: theme.primaryContrast,
    fontSize: 16,
    fontWeight: "700",
  },
  cancelDeleteButton: {
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  cancelDeleteButtonText: {
    color: theme.text,
    fontSize: 16,
    fontWeight: "600",
  },
});
