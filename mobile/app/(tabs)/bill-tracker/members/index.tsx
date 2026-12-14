import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { RemoteImage } from "@/components/RemoteImage";
import { getScrollContainerStyle } from "@/constants/screen";
import { useRouter } from "expo-router";
import { billTrackerApi } from "@/lib/api/endpoints";
import { SearchBar } from "@/components/SearchBar";
import { theme } from "@/constants/theme";
import { getImageUrl } from "@/constants/env";
import { stripHtml } from "@/lib/utils/text";
import type { Member } from "@/types/api";

function chipLabel(s: string) {
  return stripHtml(s).trim();
}

function memberRowId(m: Member): string {
  const o = m as unknown as Record<string, unknown>;
  const raw = o.id ?? o.externalId ?? o.external_id;
  return raw != null && String(raw).length > 0 ? String(raw) : "";
}

export default function MembersListScreen() {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [chamberFilter, setChamberFilter] = useState<string | null>(null);
  const [partyFilter, setPartyFilter] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await billTrackerApi.members();
      const data = res.data as any;
      const normalized = Array.isArray(data)
        ? data
        : Array.isArray(data?.members)
          ? data.members
          : [];
      setMembers(normalized);
    } catch {
      setMembers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const chambers = useMemo(() => {
    const s = new Set<string>();
    members.forEach((m) => {
      const c = m.chamber ? chipLabel(String(m.chamber)) : "";
      if (c) s.add(c);
    });
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [members]);

  const parties = useMemo(() => {
    const s = new Set<string>();
    members.forEach((m) => {
      const p = m.party ? chipLabel(String(m.party)) : "";
      if (p) s.add(p);
    });
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return members.filter((m) => {
      const ch = m.chamber ? chipLabel(String(m.chamber)) : "";
      const pt = m.party ? chipLabel(String(m.party)) : "";
      if (chamberFilter && ch !== chamberFilter) return false;
      if (partyFilter && pt !== partyFilter) return false;
      if (!q) return true;
      const blob = [
        m.name,
        m.party,
        m.state,
        m.chamber,
        (m as any).district,
        (m as any).constituency,
      ]
        .filter(Boolean)
        .map((x) => String(x).toLowerCase())
        .join(" ");
      return blob.includes(q);
    });
  }, [members, filterText, chamberFilter, partyFilter]);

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
          placeholder="Filter members by name…"
          compact
          filterQuery={filterText}
          onFilterQueryChange={setFilterText}
        />
      </View>

      <View style={styles.filtersBlock}>
        <Text style={styles.filterHeading}>Chamber</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <TouchableOpacity
            style={[styles.chip, chamberFilter === null && styles.chipActive]}
            onPress={() => setChamberFilter(null)}
          >
            <Text style={[styles.chipText, chamberFilter === null && styles.chipTextActive]}>All</Text>
          </TouchableOpacity>
          {chambers.map((c) => (
            <TouchableOpacity
              key={`ch-${c}`}
              style={[styles.chip, chamberFilter === c && styles.chipActive]}
              onPress={() => setChamberFilter(c)}
            >
              <Text style={[styles.chipText, chamberFilter === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.filterHeading}>Party</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <TouchableOpacity
            style={[styles.chip, partyFilter === null && styles.chipActive]}
            onPress={() => setPartyFilter(null)}
          >
            <Text style={[styles.chipText, partyFilter === null && styles.chipTextActive]}>All</Text>
          </TouchableOpacity>
          {parties.map((p) => (
            <TouchableOpacity
              key={`pt-${p}`}
              style={[styles.chip, partyFilter === p && styles.chipActive]}
              onPress={() => setPartyFilter(p)}
            >
              <Text style={[styles.chipText, partyFilter === p && styles.chipTextActive]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <Text style={styles.resultsCount}>
        Showing {filteredMembers.length} member{filteredMembers.length === 1 ? "" : "s"}
      </Text>

      <FlatList
        data={filteredMembers}
        keyExtractor={(item, index) => `${String((item as any).id ?? "member")}-${index}`}
        style={styles.listWrapper}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.accent} />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => {
              const mid = memberRowId(item);
              if (!mid) return;
              router.push(`/(tabs)/bill-tracker/members/${encodeURIComponent(mid)}`);
            }}
            activeOpacity={0.7}
          >
            {item.imageUrl ? (
              <RemoteImage
                uri={getImageUrl(item.imageUrl)!}
                width={44}
                height={44}
                compact
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder} />
            )}
            <View style={styles.itemText}>
              <Text style={styles.itemTitle}>{stripHtml(item.name)}</Text>
              {item.party || item.chamber ? (
                <Text style={styles.itemMeta}>
                  {[item.party, item.chamber].filter(Boolean).map((s) => stripHtml(String(s))).join(" · ")}
                </Text>
              ) : null}
              {item.state ? <Text style={styles.itemState}>{stripHtml(item.state)}</Text> : null}
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No members match your filters.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.background },
  searchWrap: { padding: 16, paddingBottom: 8 },
  filtersBlock: { paddingHorizontal: 16, paddingBottom: 8, gap: 6 },
  filterHeading: { fontSize: 12, fontWeight: "600", color: theme.textMuted, marginBottom: 4 },
  chipRow: { flexDirection: "row", gap: 8, paddingBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
  },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { fontSize: 13, color: theme.textMuted },
  chipTextActive: { color: theme.primaryContrast, fontWeight: "600" },
  listWrapper: { flex: 1 },
  list: { padding: 16, paddingTop: 8, paddingBottom: 32 },
  item: {
    padding: 14,
    backgroundColor: theme.surface,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.border,
    flexDirection: "row",
    alignItems: "center",
  },
  itemText: { flex: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.border, marginRight: 12 },
  avatarPlaceholder: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.border, marginRight: 12 },
  itemTitle: { fontSize: 16, fontWeight: "600", color: theme.text },
  itemMeta: { fontSize: 13, color: theme.textMuted, marginTop: 4 },
  itemState: { fontSize: 12, color: theme.placeholder, marginTop: 2 },
  empty: { color: theme.placeholder, textAlign: "center", marginTop: 24 },
  resultsCount: { color: theme.textMuted, fontSize: 12, paddingHorizontal: 16, marginTop: -4, marginBottom: 10, fontWeight: "600" },
});
