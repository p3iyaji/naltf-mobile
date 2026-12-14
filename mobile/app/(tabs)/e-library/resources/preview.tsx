import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import WebView from "react-native-webview";
import { theme } from "@/constants/theme";
import { getToken } from "@/store/auth";
import { resourcesApi } from "@/lib/api/endpoints";
import { getValidationMessage } from "@/lib/api/client";
import { BackToSearchBar } from "@/components/BackToSearchBar";
import type { Resource } from "@/types/api";

function paramFirst(v: string | string[] | undefined): string | undefined {
  if (v == null) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

function isProbablyPdf(url: string): boolean {
  return /\.pdf(\?|#|$)/i.test(url);
}

export default function ResourcePreviewScreen() {
  const router = useRouter();
  const { url, title, resourceId: resourceIdParam } = useLocalSearchParams<{
    url?: string | string[];
    title?: string | string[];
    resourceId?: string | string[];
  }>();
  const safeTitle = paramFirst(title);
  const resourceId = paramFirst(resourceIdParam);

  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [onReadingList, setOnReadingList] = useState<boolean | null>(null);
  const [listCheckLoading, setListCheckLoading] = useState(false);
  const [toggleLoading, setToggleLoading] = useState(false);

  const targetUrl = useMemo(() => {
    const raw = paramFirst(url as string | string[] | undefined);
    if (!raw) return null;
    const s = String(raw);
    if (isProbablyPdf(s)) {
      return `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(s)}`;
    }
    return s;
  }, [url]);

  const refreshReadingListState = useCallback(async () => {
    if (!resourceId) {
      setOnReadingList(null);
      return;
    }
    const token = await getToken();
    if (!token) {
      setHasToken(false);
      setOnReadingList(null);
      return;
    }
    setHasToken(true);
    setListCheckLoading(true);
    try {
      const res = await resourcesApi.readingList();
      const list = (res.data as Resource[]) ?? [];
      const idStr = String(resourceId);
      setOnReadingList(list.some((r) => String(r.id) === idStr));
    } catch {
      setOnReadingList(null);
    } finally {
      setListCheckLoading(false);
    }
  }, [resourceId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getToken();
      if (cancelled) return;
      setHasToken(Boolean(token));
      if (token && resourceId) {
        await refreshReadingListState();
      } else {
        setOnReadingList(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [resourceId, refreshReadingListState]);

  const addToList = async () => {
    if (!resourceId) return;
    setToggleLoading(true);
    try {
      await resourcesApi.addToReadingList(resourceId);
      setOnReadingList(true);
    } catch (e) {
      Alert.alert("Could not add", getValidationMessage(e, "Try again later."));
    } finally {
      setToggleLoading(false);
    }
  };

  const removeFromList = async () => {
    if (!resourceId) return;
    setToggleLoading(true);
    try {
      await resourcesApi.removeFromReadingList(resourceId);
      setOnReadingList(false);
    } catch (e) {
      Alert.alert("Could not remove", getValidationMessage(e, "Try again later."));
    } finally {
      setToggleLoading(false);
    }
  };

  if (!targetUrl) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Preview unavailable</Text>
        <Text style={styles.subtitle}>No file URL provided.</Text>
      </View>
    );
  }

  const showReadingRow = Boolean(resourceId);

  return (
    <View style={styles.container}>
      <BackToSearchBar />
      {safeTitle ? <Text style={styles.headerTitle} numberOfLines={1}>{safeTitle}</Text> : null}
      {showReadingRow ? (
        <View style={styles.readingRow}>
          {hasToken === false ? (
            <TouchableOpacity
              style={styles.readingBtnSecondary}
              onPress={() => router.push("/(auth)/login")}
              activeOpacity={0.85}
            >
              <Text style={styles.readingBtnSecondaryText}>Sign in to save to reading list</Text>
            </TouchableOpacity>
          ) : listCheckLoading || hasToken === null ? (
            <View style={styles.readingLoading}>
              <ActivityIndicator size="small" color={theme.accent} />
              <Text style={styles.readingHint}>Checking reading list…</Text>
            </View>
          ) : onReadingList === true ? (
            <TouchableOpacity
              style={[styles.readingBtn, styles.readingBtnOutline]}
              onPress={removeFromList}
              disabled={toggleLoading}
              activeOpacity={0.85}
            >
              {toggleLoading ? (
                <ActivityIndicator color={theme.accent} />
              ) : (
                <Text style={styles.readingBtnOutlineText}>Remove from reading list</Text>
              )}
            </TouchableOpacity>
          ) : onReadingList === false ? (
            <TouchableOpacity
              style={styles.readingBtn}
              onPress={addToList}
              disabled={toggleLoading}
              activeOpacity={0.85}
            >
              {toggleLoading ? (
                <ActivityIndicator color={theme.primaryContrast} />
              ) : (
                <Text style={styles.readingBtnText}>Add to reading list</Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.readingBtnSecondary} onPress={refreshReadingListState} activeOpacity={0.85}>
              <Text style={styles.readingBtnSecondaryText}>Could not load list — tap to retry</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}
      <WebView
        style={styles.webview}
        source={{ uri: targetUrl }}
        startInLoadingState={false}
        setSupportMultipleWindows={false}
        javaScriptEnabled
        domStorageEnabled
        incognito
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  webview: { flex: 1 },
  headerTitle: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: theme.text,
    fontSize: 14,
    fontWeight: "600",
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    backgroundColor: theme.surface,
  },
  readingRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  readingBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: theme.primary,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  readingBtnText: { color: theme.primaryContrast, fontSize: 14, fontWeight: "600" },
  readingBtnOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: theme.accent,
  },
  readingBtnOutlineText: { color: theme.accent, fontSize: 14, fontWeight: "600" },
  readingBtnSecondary: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: theme.background,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: "center",
  },
  readingBtnSecondaryText: { color: theme.text, fontSize: 14, fontWeight: "500", textAlign: "center" },
  readingLoading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 8,
  },
  readingHint: { fontSize: 13, color: theme.textMuted },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: theme.background },
  title: { fontSize: 18, fontWeight: "700", color: theme.text, marginBottom: 8 },
  subtitle: { color: theme.textMuted, textAlign: "center" },
});
