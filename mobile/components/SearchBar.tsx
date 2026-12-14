import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Keyboard } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/theme";

export type SearchNavigateScope = "global" | "library" | "billtracker";

type Props = {
  /** Optional placeholder override */
  placeholder?: string;
  /** Optional compact style (e.g. smaller height) */
  compact?: boolean;
  /**
   * Tab context for advanced search: Latest News = global (all sections),
   * E-Library / Bill Tracker hubs = scoped.
   */
  navigateScope?: SearchNavigateScope;
  /**
   * Local list filtering: no navigation. Parent owns the query string.
   */
  filterQuery?: string;
  onFilterQueryChange?: (text: string) => void;
  /** Called when return / search button is pressed in local filter mode (trimmed query). */
  onFilterSubmit?: (trimmedQuery: string) => void;
};

export function SearchBar({
  placeholder = "Search E-Library, FAQs…",
  compact,
  navigateScope = "global",
  filterQuery,
  onFilterQueryChange,
  onFilterSubmit,
}: Props) {
  const router = useRouter();
  const [internalQuery, setInternalQuery] = useState("");
  const isLocalFilter = onFilterQueryChange != null;
  const query = isLocalFilter ? (filterQuery ?? "") : internalQuery;
  const setQuery = isLocalFilter ? onFilterQueryChange : setInternalQuery;
  const safePlaceholder = String(placeholder);
  const searchEmoji = "S";

  const handleSubmit = () => {
    if (isLocalFilter) {
      onFilterSubmit?.(query.trim());
      Keyboard.dismiss();
      return;
    }
    const q = query.trim();
    router.push({
      pathname: "/(tabs)/search",
      params: {
        ...(q ? { q } : {}),
        ...(navigateScope !== "global" ? { scope: navigateScope } : {}),
      },
    });
  };

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      <TextInput
        style={[styles.input, compact && styles.inputCompact]}
        placeholder={safePlaceholder}
        placeholderTextColor={theme.placeholder}
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={handleSubmit}
        returnKeyType="search"
      />
      <TouchableOpacity style={[styles.btn, compact && styles.btnCompact]} onPress={handleSubmit}>
        <Text
          style={{
            color: theme.primaryContrast,
            fontSize: compact ? 18 : 22,
            lineHeight: 22,
          }}
        >
          {searchEmoji}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    overflow: "hidden",
  },
  wrapCompact: {
    borderRadius: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: theme.text,
  },
  inputCompact: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 15,
  },
  btn: {
    backgroundColor: theme.primary,
    paddingVertical: 12,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  btnCompact: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
});
