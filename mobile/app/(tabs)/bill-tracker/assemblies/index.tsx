import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { getScrollContainerStyle } from "@/constants/screen";
import { useRouter } from "expo-router";
import { billTrackerApi } from "@/lib/api/endpoints";
import { SearchBar } from "@/components/SearchBar";
import { theme } from "@/constants/theme";
import { stripHtml } from "@/lib/utils/text";
import type { Assembly } from "@/types/api";

function formatDate(s: string | undefined) {
  if (!s) return "—";
  try {
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toLocaleDateString();
  } catch {
    return s;
  }
}

export default function AssembliesListScreen() {
  const router = useRouter();
  const [assemblies, setAssemblies] = useState<Assembly[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await billTrackerApi.assemblies();
      setAssemblies(res.data ?? []);
    } catch {
      setAssemblies([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.container, getScrollContainerStyle()]}>
      <View style={styles.searchWrap}>
        <SearchBar placeholder="Search assemblies…" compact />
      </View>
      <FlatList
        data={assemblies}
        keyExtractor={(item) => item.id}
        style={styles.listWrapper}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.accent} />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => router.push(`/(tabs)/bill-tracker/assemblies/${item.id}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.itemTitle}>{stripHtml(item.name)}</Text>
            {item.status ? <Text style={styles.itemMeta}>{stripHtml(item.status)}</Text> : null}
            {item.startDate ? <Text style={styles.itemDate}>{formatDate(item.startDate)} – {item.endDate ? formatDate(item.endDate) : "present"}</Text> : null}
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No assemblies found.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.background },
  searchWrap: { padding: 16, paddingBottom: 8 },
  listWrapper: { flex: 1 },
  list: { padding: 16, paddingBottom: 32 },
  item: { padding: 16, backgroundColor: theme.surface, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  itemTitle: { fontSize: 16, fontWeight: "600", color: theme.text },
  itemMeta: { fontSize: 13, color: theme.textMuted, marginTop: 4 },
  itemDate: { fontSize: 12, color: theme.placeholder, marginTop: 2 },
  empty: { color: theme.placeholder, textAlign: "center", marginTop: 24 },
});
