import { useState } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { contentApi } from "@/lib/api/endpoints";
import { ApiError, getValidationMessage } from "@/lib/api/client";
import { theme } from "@/constants/theme";
import { stripHtml } from "@/lib/utils/text";
import type { AppUpcomingEvent } from "@/types/api";

type Props = {
  visible: boolean;
  event: AppUpcomingEvent | null;
  hasAuthToken: boolean;
  onClose: () => void;
  onSuccess: (eventId: number) => void;
};

export function EventRegistrationModal({ visible, event, hasAuthToken, onClose, onSuccess }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPhone("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const submit = async () => {
    if (!event) return;
    setSubmitting(true);
    try {
      if (hasAuthToken) {
        await contentApi.registerForEvent(event.id);
      } else {
        const n = name.trim();
        const em = email.trim();
        if (!n || !em) {
          Alert.alert("Missing details", "Please enter your name and email.");
          setSubmitting(false);
          return;
        }
        await contentApi.registerForEvent(event.id, {
          name: n,
          email: em,
          phone: phone.trim() || undefined,
        });
      }
      onSuccess(event.id);
      resetForm();
      Alert.alert("Registered", "You are signed up for this event.");
    } catch (e) {
      const msg = getValidationMessage(e, "Could not complete registration.");
      Alert.alert("Registration", msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!event) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.overlay}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.sheetTitle}>Register for event</Text>
            <Text style={styles.eventTitle}>{stripHtml(event.title)}</Text>
            {event.location ? (
              <Text style={styles.eventMeta}>{stripHtml(event.location)}</Text>
            ) : null}

            {hasAuthToken ? (
              <Text style={styles.hint}>
                You will be registered using the name and email on your account.
              </Text>
            ) : (
              <>
                <Text style={styles.hint}>
                  Enter your details to register. Or sign in if you already have an account.
                </Text>
                <TouchableOpacity
                  style={styles.linkBtn}
                  onPress={() => {
                    handleClose();
                    router.push("/(auth)/login");
                  }}
                >
                  <Text style={styles.linkBtnText}>Sign in</Text>
                </TouchableOpacity>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Full name"
                  placeholderTextColor={theme.placeholder}
                  autoCapitalize="words"
                />
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={theme.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.label}>Phone (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Phone number"
                  placeholderTextColor={theme.placeholder}
                  keyboardType="phone-pad"
                />
              </>
            )}
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={handleClose} disabled={submitting}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              onPress={submit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color={theme.primaryContrast} />
              ) : (
                <Text style={styles.submitBtnText}>Register</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(44,24,16,0.45)" },
  sheet: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 8,
    maxHeight: "88%",
    borderTopWidth: 1,
    borderColor: theme.border,
  },
  handleWrap: { alignItems: "center", paddingVertical: 8 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: theme.border },
  sheetTitle: { fontSize: 13, fontWeight: "600", color: theme.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  eventTitle: { fontSize: 18, fontWeight: "700", color: theme.text, marginTop: 8 },
  eventMeta: { fontSize: 14, color: theme.textMuted, marginTop: 4 },
  hint: { fontSize: 14, color: theme.textMuted, marginTop: 14, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: "600", color: theme.text, marginTop: 14 },
  input: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.text,
    backgroundColor: theme.background,
  },
  linkBtn: { alignSelf: "flex-start", marginTop: 10 },
  linkBtnText: { fontSize: 15, fontWeight: "600", color: theme.accent },
  actions: { flexDirection: "row", gap: 12, marginTop: 20, paddingTop: 4 },
  cancelBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },
  cancelBtnText: { fontSize: 16, fontWeight: "600", color: theme.text },
  submitBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: theme.primary,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { fontSize: 16, fontWeight: "600", color: theme.primaryContrast },
});
