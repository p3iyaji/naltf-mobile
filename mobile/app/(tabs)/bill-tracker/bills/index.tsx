import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { billTrackerApi } from "@/lib/api/endpoints";
import { SearchBar } from "@/components/SearchBar";
import { theme } from "@/constants/theme";
import { stripHtml } from "@/lib/utils/text";
import { getScrollContainerStyle } from "@/constants/screen";
import type { Bill } from "@/types/api";

const SOURCE_OPTIONS = ["All", "Legislative"] as const;
const STATUS_OPTIONS = ["All", "Passed", "Awaiting 2nd Reading", "Awaiting Committee Report", "Withdrawn"] as const;

function extractBillsPayload(res: unknown): Bill[] {
  const r = res as { success?: boolean; data?: unknown; bills?: unknown };
  if (r && typeof r === "object" && r.success === false) {
    return [];
  }
  const data = r?.data;
  if (Array.isArray(data)) return data as Bill[];
  if (data && typeof data === "object" && !Array.isArray(data)) {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.bills)) return o.bills as Bill[];
    if (Array.isArray(o.data)) return o.data as Bill[];
    const inner = o.data;
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      const d2 = inner as Record<string, unknown>;
      if (Array.isArray(d2.bills)) return d2.bills as Bill[];
    }
  }
  if (Array.isArray(r?.bills)) return r.bills as Bill[];
  return [];
}

export default function BillsListScreen() {
  const router = useRouter();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<(typeof SOURCE_OPTIONS)[number]>("All");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_OPTIONS)[number]>("All");
  const [filterText, setFilterText] = useState("");

  const load = async () => {
    try {
      const res = await billTrackerApi.bills({
        // External billtracker source values are typically lowercase.
        source: sourceFilter === "All" ? undefined : sourceFilter.toLowerCase(),
        status: statusFilter === "All" ? undefined : statusFilter,
      });
      setBills(extractBillsPayload(res));
    } catch {
      setBills([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter, sourceFilter]);

  const filteredBills = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter((b) => {
      const blob = [b.title, b.number, b.status, b.sponsorName, b.summary]
        .filter(Boolean)
        .map((x) => String(x).toLowerCase())
        .join(" ");
      return blob.includes(q);
    });
  }, [bills, filterText]);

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
        <SearchBar
          placeholder="Filter bills by title, number…"
          compact
          filterQuery={filterText}
          onFilterQueryChange={setFilterText}
        />
      </View>
      <Text style={styles.filterLabel}>Filter by source</Text>
      <View style={styles.chipRow}>
        <FlatList
          horizontal
          data={[...SOURCE_OPTIONS]}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.chips}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.chip, sourceFilter === item ? styles.chipActive : null]}
              onPress={() => {
                if (sourceFilter === item) {
                  setRefreshing(true);
                  load();
                } else {
                  setSourceFilter(item);
                  // Source filtering is not consistently supported by the upstream BillTracker,
                  // so we keep filter state simple: selecting source clears status.
                  setStatusFilter("All");
                }
              }}
            >
              <Text style={[styles.chipText, sourceFilter === item ? styles.chipTextActive : null]} numberOfLines={1}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>
      <Text style={styles.filterLabel}>Filter by status</Text>
      <View style={styles.chipRow}>
        <FlatList
          horizontal
          data={[...STATUS_OPTIONS]}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.chips}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.chip, statusFilter === item ? styles.chipActive : null]}
              onPress={() => {
                if (statusFilter === item) {
                  setRefreshing(true);
                  load();
                } else {
                  setStatusFilter(item);
                  // Keep filter logic simple: selecting status clears source.
                  setSourceFilter("All");
                }
              }}
            >
              <Text style={[styles.chipText, statusFilter === item ? styles.chipTextActive : null]} numberOfLines={1}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>
      <Text style={styles.resultsCount}>
        Showing {filteredBills.length} bill{filteredBills.length === 1 ? "" : "s"}
        {filterText.trim() ? ` (of ${bills.length})` : ""}
      </Text>
      <FlatList
        data={filteredBills}
        keyExtractor={(item, index) => String(item.id ?? item.number ?? index)}
        style={styles.listWrapper}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.accent} />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => router.push(`/(tabs)/bill-tracker/bills/${item.id}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.itemNumber}>{stripHtml(String(item.number ?? item.id))}</Text>
            <Text style={styles.itemTitle} numberOfLines={2}>{stripHtml(item.title)}</Text>
            {item.status ? <Text style={styles.itemMeta}>{stripHtml(item.status)}</Text> : null}
            {item.sponsorName ? <Text style={styles.itemSponsor}>Sponsor: {stripHtml(item.sponsorName)}</Text> : null}
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No bills found.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.background },
  searchWrap: { padding: 16, paddingBottom: 8 },
  filterLabel: { fontSize: 12, color: theme.textMuted, paddingHorizontal: 16, marginBottom: 4 },
  chipRow: { height: 36, marginBottom: 8 },
  chips: { paddingHorizontal: 16, alignItems: "center" },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, marginRight: 6, justifyContent: "center" },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { color: theme.textMuted, fontSize: 12 },
  chipTextActive: { color: theme.primaryContrast, fontWeight: "600" },
  listWrapper: { flex: 1 },
  list: { padding: 16, paddingBottom: 32 },
  item: { padding: 16, backgroundColor: theme.surface, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  itemNumber: { fontSize: 12, color: theme.primary, fontWeight: "600", marginBottom: 4 },
  itemTitle: { fontSize: 16, fontWeight: "600", color: theme.text },
  itemMeta: { fontSize: 13, color: theme.textMuted, marginTop: 4 },
  itemSponsor: { fontSize: 12, color: theme.placeholder, marginTop: 2 },
  empty: { color: theme.placeholder, textAlign: "center", marginTop: 24 },
  resultsCount: { color: theme.textMuted, fontSize: 12, paddingHorizontal: 16, marginTop: 4, marginBottom: 8, fontWeight: "600" },
});
