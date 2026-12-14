import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { theme } from "@/constants/theme";

function paramFirst(v: string | string[] | undefined): string | undefined {
  if (v == null) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

/**
 * When the user opened this screen from advanced search (`fromSearch=1` in the route),
 * shows a clear control to return to the search tab.
 */
export function BackToSearchBar() {
  const params = useLocalSearchParams<{ fromSearch?: string | string[] }>();
  const router = useRouter();
  const v = paramFirst(params.fromSearch);
  if (v !== "1" && v !== "true") return null;

  return (
    <View style={styles.bar}>
      <TouchableOpacity
        style={styles.row}
        onPress={() => router.replace("/(tabs)/search")}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Back to search results"
      >
        <Ionicons name="chevron-back" size={22} color={theme.primary} />
        <Text style={styles.label}>Back to search</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: theme.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  label: { fontSize: 16, fontWeight: "600", color: theme.primary },
});
