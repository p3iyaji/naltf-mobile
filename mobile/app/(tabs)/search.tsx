import { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
  Linking,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { searchApi, categoriesApi } from "@/lib/api/endpoints";
import type { Category, Resource, Faq, Bill, Member, Assembly, NewsPost, SearchResults } from "@/types/api";
import { theme } from "@/constants/theme";
import { stripHtml } from "@/lib/utils/text";

type SearchType =
  | "all"
  | "library"
  | "billtracker"
  | "categories"
  | "resources"
  | "faqs"
  | "bills"
  | "members"
  | "assemblies"
  | "news"
  | "pages";

const GLOBAL_CHIPS: { key: SearchType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "categories", label: "Categories" },
  { key: "resources", label: "Resources" },
  { key: "faqs", label: "FAQs" },
  { key: "news", label: "News" },
  { key: "pages", label: "Pages" },
  { key: "bills", label: "Bills" },
  { key: "members", label: "Members" },
  { key: "assemblies", label: "Assemblies" },
];

const LIBRARY_CHIPS: { key: SearchType; label: string }[] = [
  { key: "library", label: "All" },
  { key: "categories", label: "Categories" },
  { key: "resources", label: "Resources" },
  { key: "faqs", label: "FAQs" },
];

const BILLTRACKER_CHIPS: { key: SearchType; label: string }[] = [
  { key: "billtracker", label: "All" },
  { key: "bills", label: "Bills" },
  { key: "members", label: "Members" },
  { key: "assemblies", label: "Assemblies" },
];

const MONTH_CHIPS: { value: number; label: string }[] = [
  { value: 1, label: "Jan" },
  { value: 2, label: "Feb" },
  { value: 3, label: "Mar" },
  { value: 4, label: "Apr" },
  { value: 5, label: "May" },
  { value: 6, label: "Jun" },
  { value: 7, label: "Jul" },
  { value: 8, label: "Aug" },
  { value: 9, label: "Sep" },
  { value: 10, label: "Oct" },
  { value: 11, label: "Nov" },
  { value: 12, label: "Dec" },
];

function buildYearOptions(): (number | null)[] {
  const y = new Date().getFullYear();
  return [null, ...Array.from({ length: 18 }, (_, i) => y - i)];
}

function allowsBillTrackerBrowseWithoutQuery(t: SearchType): boolean {
  return t === "billtracker" || t === "bills" || t === "members" || t === "assemblies";
}

function ensureArray<T>(x: T[] | Record<string, T> | null | undefined): T[] {
  if (x == null) return [];
  if (Array.isArray(x)) return x;
  return Object.values(x);
}

function ResultIcon({ name }: { name: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.resultIconWrap}>
      <Ionicons name={name} size={22} color={theme.primary} />
    </View>
  );
}

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; scope?: string }>();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SearchType>("all");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [debugCounts, setDebugCounts] = useState<Record<string, number> | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterYear, setFilterYear] = useState<number | null>(null);
  const [filterMonth, setFilterMonth] = useState<number | null>(null);
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const yearOptions = useMemo(() => buildYearOptions(), []);

  const entryScope = useMemo((): "global" | "library" | "billtracker" => {
    if (params.scope === "library") return "library";
    if (params.scope === "billtracker") return "billtracker";
    return "global";
  }, [params.scope]);

  const chipDefs = useMemo(() => {
    if (entryScope === "library") return LIBRARY_CHIPS;
    if (entryScope === "billtracker") return BILLTRACKER_CHIPS;
    return GLOBAL_CHIPS;
  }, [entryScope]);

  const showLibraryFilters = entryScope === "library" || entryScope === "global";

  const searchRequestParams = useCallback(
    (q: string, searchType: SearchType) => {
      const p: Parameters<typeof searchApi.advanced>[0] = { q: q.trim(), type: searchType };
      if (filterYear != null) p.year = filterYear;
      if (filterMonth != null) p.month = filterMonth;
      if (filterCategoryId != null && showLibraryFilters) p.category_id = filterCategoryId;
      return p;
    },
    [filterYear, filterMonth, filterCategoryId, showLibraryFilters]
  );

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (filterYear != null) parts.push(String(filterYear));
    if (filterMonth != null) {
      parts.push(MONTH_CHIPS.find((m) => m.value === filterMonth)?.label ?? String(filterMonth));
    }
    if (filterCategoryId != null) {
      const c = categories.find((x) => x.id === filterCategoryId);
      parts.push(c ? stripHtml(c.name) : `Category ${filterCategoryId}`);
    }
    return parts.length ? parts.join(" · ") : null;
  }, [filterYear, filterMonth, filterCategoryId, categories]);

  useEffect(() => {
    if (entryScope === "billtracker") {
      setCategories([]);
      return;
    }
    let cancelled = false;
    categoriesApi
      .list()
      .then((res) => {
        if (!cancelled) setCategories(res.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [entryScope]);

  useEffect(() => {
    if (params.q == null || params.q === "") return;
    const initialType: SearchType =
      entryScope === "library" ? "library" : entryScope === "billtracker" ? "billtracker" : "all";
    setQuery(String(params.q));
    setType(initialType);
    setSearched(true);
    setLoading(true);
    setResults(null);
    setErrorText(null);
    setDebugCounts(null);
    const q = String(params.q).trim();
    searchApi
      .advanced({ q, type: initialType })
      .then((res) => {
        setResults(normalizeSearchResults(res.results));
        setDebugCounts(res.counts ?? null);
      })
      .catch((e) => {
        console.error("Search failed", e);
        setErrorText("Search failed. Please try again.");
        setResults(emptyResults());
        setDebugCounts(null);
      })
      .finally(() => setLoading(false));
  }, [params.q, entryScope]);

  const runSearch = async (nextType?: SearchType) => {
    Keyboard.dismiss();
    const q = query.trim();
    const effectiveType = nextType !== undefined ? nextType : type;
    if (nextType !== undefined) {
      setType(nextType);
    }
    setSearched(true);
    if (!q && !allowsBillTrackerBrowseWithoutQuery(effectiveType)) {
      setResults(null);
      return;
    }
    setLoading(true);
    setResults(null);
    setErrorText(null);
    setDebugCounts(null);
    try {
      const res = await searchApi.advanced(searchRequestParams(q, effectiveType));
      setResults(normalizeSearchResults(res.results));
      setDebugCounts(res.counts ?? null);
    } catch (e) {
      console.error("Search failed", e);
      setErrorText("Search failed. Please try again.");
      setResults(emptyResults());
      setDebugCounts(null);
    } finally {
      setLoading(false);
    }
  };

  function normalizeSearchResults(r: SearchResults): SearchResults {
    const bt = r.bill_tracker ?? { bills: [], members: [], assemblies: [] };
    const wp = r.wordpress ?? { news: [], pages: [] };
    return {
      categories: ensureArray(r.categories),
      resources: ensureArray(r.resources),
      faqs: ensureArray(r.faqs),
      bill_tracker: {
        bills: ensureArray(bt.bills),
        members: ensureArray(bt.members),
        assemblies: ensureArray(bt.assemblies),
      },
      wordpress: { news: ensureArray(wp.news), pages: ensureArray(wp.pages) },
    };
  }

  function emptyResults(): SearchResults {
    return {
      categories: [],
      resources: [],
      faqs: [],
      bill_tracker: { bills: [], members: [], assemblies: [] },
      wordpress: { news: [], pages: [] },
    };
  }

  const total =
    results
      ? results.categories.length + results.resources.length + results.faqs.length +
        (results.bill_tracker?.bills?.length ?? 0) +
        (results.bill_tracker?.members?.length ?? 0) +
        (results.bill_tracker?.assemblies?.length ?? 0) +
        (results.wordpress?.news?.length ?? 0) +
        (results.wordpress?.pages?.length ?? 0)
      : 0;

  type ListItem = {
    type: "category" | "resource" | "faq" | "news" | "page" | "bill" | "member" | "assembly";
    item: Category | Resource | Faq | NewsPost | Bill | Member | Assembly;
  };

  const listData: ListItem[] = useMemo(() => {
    const out: ListItem[] = [];
    if (!results) return out;
    const cat = ensureArray(results.categories);
    const res = ensureArray(results.resources);
    const faqs = ensureArray(results.faqs);
    const news = ensureArray(results.wordpress?.news);
    const pages = ensureArray(results.wordpress?.pages);
    const bills = ensureArray(results.bill_tracker?.bills);
    const members = ensureArray(results.bill_tracker?.members);
    const assemblies = ensureArray(results.bill_tracker?.assemblies);
    cat.forEach((c) => out.push({ type: "category", item: c }));
    res.forEach((r) => out.push({ type: "resource", item: r }));
    faqs.forEach((f) => out.push({ type: "faq", item: f }));
    news.forEach((n) => out.push({ type: "news", item: n }));
    pages.forEach((p) => out.push({ type: "page", item: p }));
    bills.forEach((b) => out.push({ type: "bill", item: b }));
    members.forEach((m) => out.push({ type: "member", item: m }));
    assemblies.forEach((a) => out.push({ type: "assembly", item: a }));
    return out;
  }, [results]);

  const renderResultItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === "category") {
        const c = item.item as Category;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/e-library/categories/[id]",
                params: { id: String(c.id), fromSearch: "1" },
              })
            }
          >
            <ResultIcon name="folder-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle}>{stripHtml(c.name)}</Text>
              <Text style={styles.resultType}>Category</Text>
            </View>
          </TouchableOpacity>
        );
      }
      if (item.type === "resource") {
        const r = item.item as Resource;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/e-library/resources/[id]",
                params: { id: String(r.id), fromSearch: "1" },
              })
            }
          >
            <ResultIcon name="document-text-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle} numberOfLines={2}>{stripHtml(r.title)}</Text>
              <Text style={styles.resultType}>Resource</Text>
            </View>
          </TouchableOpacity>
        );
      }
      if (item.type === "faq") {
        const f = item.item as Faq;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() =>
              router.push({ pathname: "/(tabs)/faqs/[id]", params: { id: String(f.id), fromSearch: "1" } })
            }
          >
            <ResultIcon name="help-circle-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle} numberOfLines={2}>{stripHtml(f.question)}</Text>
              <Text style={styles.resultType}>FAQ</Text>
            </View>
          </TouchableOpacity>
        );
      }
      if (item.type === "news") {
        const n = item.item as NewsPost;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() =>
              router.push({ pathname: "/(tabs)/news/[id]", params: { id: String(n.id), fromSearch: "1" } })
            }
          >
            <ResultIcon name="newspaper-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle} numberOfLines={2}>{stripHtml(n.title)}</Text>
              <Text style={styles.resultType}>News</Text>
            </View>
          </TouchableOpacity>
        );
      }
      if (item.type === "page") {
        const p = item.item as NewsPost;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() => {
              if (p.link) void Linking.openURL(p.link);
            }}
            disabled={!p.link}
          >
            <ResultIcon name="globe-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle} numberOfLines={2}>{stripHtml(p.title)}</Text>
              <Text style={styles.resultType}>Website page{p.link ? "" : " · no link"}</Text>
            </View>
          </TouchableOpacity>
        );
      }
      if (item.type === "bill") {
        const b = item.item as Bill;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/bill-tracker/bills/[id]",
                params: { id: String(b.id), fromSearch: "1" },
              })
            }
          >
            <ResultIcon name="document-attach-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle} numberOfLines={2}>
                {b.number ? `${stripHtml(b.number)} – ` : ""}{stripHtml(b.title)}
              </Text>
              <Text style={styles.resultType}>Bill{b.status ? ` · ${stripHtml(b.status)}` : ""}</Text>
            </View>
          </TouchableOpacity>
        );
      }
      if (item.type === "member") {
        const m = item.item as Member;
        return (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() =>
              router.push({
                pathname: "/(tabs)/bill-tracker/members/[id]",
                params: { id: String(m.id), fromSearch: "1" },
              })
            }
          >
            <ResultIcon name="person-outline" />
            <View style={styles.resultContent}>
              <Text style={styles.resultTitle}>{stripHtml(m.name)}</Text>
              <Text style={styles.resultType}>Member{m.chamber ? ` · ${stripHtml(m.chamber)}` : ""}</Text>
            </View>
          </TouchableOpacity>
        );
      }
      const a = item.item as Assembly;
      return (
        <TouchableOpacity
          style={styles.resultItem}
          onPress={() =>
            router.push({
              pathname: "/(tabs)/bill-tracker/assemblies/[id]",
              params: { id: String(a.id), fromSearch: "1" },
            })
          }
        >
          <ResultIcon name="business-outline" />
          <View style={styles.resultContent}>
            <Text style={styles.resultTitle}>{stripHtml(a.name)}</Text>
            <Text style={styles.resultType}>Assembly{a.status ? ` · ${stripHtml(a.status)}` : ""}</Text>
          </View>
        </TouchableOpacity>
      );
    },
    [router]
  );

  const countPairs: [string, number][] = debugCounts
    ? [
        ["News", debugCounts.news ?? 0],
        ["Pages", debugCounts.pages ?? 0],
        ["Categories", debugCounts.categories ?? 0],
        ["Resources", debugCounts.resources ?? 0],
        ["FAQs", debugCounts.faqs ?? 0],
        ["Bills", debugCounts.bills ?? 0],
        ["Members", debugCounts.members ?? 0],
        ["Assemblies", debugCounts.assemblies ?? 0],
      ]
    : [];

  const listHeader = (
    <View>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Search news, library, bills…"
          placeholderTextColor={theme.placeholder}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => void runSearch()}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={() => void runSearch()}
          accessibilityLabel="Run search"
        >
          <Ionicons name="search" size={22} color={theme.primaryContrast} />
        </TouchableOpacity>
      </View>

      {filterSummary ? (
        <Text style={styles.filterSummaryText} numberOfLines={2}>
          Active filters: {filterSummary}
        </Text>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}
        nestedScrollEnabled
      >
        {chipDefs.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.chip, type === t.key && styles.chipActive]}
            onPress={() => void runSearch(t.key)}
          >
            <Text style={[styles.chipText, type === t.key && styles.chipTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={styles.filtersToggle}
        onPress={() => setFiltersOpen((o) => !o)}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityState={{ expanded: filtersOpen }}
      >
        <Ionicons name="options-outline" size={20} color={theme.primary} />
        <Text style={styles.filtersToggleText}>Refine by date and category</Text>
        <Ionicons
          name={filtersOpen ? "chevron-up" : "chevron-down"}
          size={20}
          color={theme.textMuted}
          style={styles.filtersChevron}
        />
      </TouchableOpacity>

      {filtersOpen ? (
        <View style={styles.filtersCard}>
          <Text style={styles.filterHint}>
            Date filters apply to resources, news, and pages. For bills and assemblies, pick a publication year to filter
            by date (month narrows within that year). Members and categories ignore date filters.
          </Text>

          <Text style={styles.filterLabel}>Publication year</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
            nestedScrollEnabled
          >
            {yearOptions.map((y) => (
              <TouchableOpacity
                key={y === null ? "y-any" : `y-${y}`}
                style={[styles.filterChip, filterYear === y && styles.filterChipOn]}
                onPress={() => setFilterYear(y)}
              >
                <Text style={[styles.filterChipTxt, filterYear === y && styles.filterChipTxtOn]}>
                  {y === null ? "Any" : String(y)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.filterLabel}>Month</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
            nestedScrollEnabled
          >
            <TouchableOpacity
              style={[styles.filterChip, filterMonth === null && styles.filterChipOn]}
              onPress={() => setFilterMonth(null)}
            >
              <Text style={[styles.filterChipTxt, filterMonth === null && styles.filterChipTxtOn]}>Any</Text>
            </TouchableOpacity>
            {MONTH_CHIPS.map((m) => (
              <TouchableOpacity
                key={`m-${m.value}`}
                style={[styles.filterChip, filterMonth === m.value && styles.filterChipOn]}
                onPress={() => setFilterMonth(m.value)}
              >
                <Text style={[styles.filterChipTxt, filterMonth === m.value && styles.filterChipTxtOn]}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {showLibraryFilters ? (
            <>
              <Text style={styles.filterLabel}>Resource category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterChipsRow}
                nestedScrollEnabled
              >
                <TouchableOpacity
                  style={[styles.filterChip, filterCategoryId === null && styles.filterChipOn]}
                  onPress={() => setFilterCategoryId(null)}
                >
                  <Text style={[styles.filterChipTxt, filterCategoryId === null && styles.filterChipTxtOn]}>All</Text>
                </TouchableOpacity>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[styles.filterChip, filterCategoryId === cat.id && styles.filterChipOn]}
                    onPress={() => setFilterCategoryId(cat.id)}
                  >
                    <Text
                      style={[styles.filterChipTxt, filterCategoryId === cat.id && styles.filterChipTxtOn]}
                      numberOfLines={1}
                    >
                      {stripHtml(cat.name)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          ) : null}

          <View style={styles.filterActions}>
            <TouchableOpacity
              style={styles.clearFiltersBtn}
              onPress={() => {
                setFilterYear(null);
                setFilterMonth(null);
                setFilterCategoryId(null);
              }}
            >
              <Text style={styles.clearFiltersBtnText}>Clear</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyFiltersBtn} onPress={() => void runSearch()}>
              <Text style={styles.applyFiltersBtnText}>Apply filters</Text>
              <Ionicons name="arrow-forward" size={18} color={theme.primaryContrast} style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingBanner}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      ) : null}

      {!loading && searched && results ? (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {total} result{total !== 1 ? "s" : ""}
          </Text>
          {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
          {!errorText && debugCounts && total > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.countPillsRow}
              style={styles.countPillsScroll}
              nestedScrollEnabled
            >
              {countPairs.map(([label, n]) => (
                <View key={label} style={styles.countPill}>
                  <Text style={styles.countPillLabel}>{label}</Text>
                  <Text style={styles.countPillValue}>{n}</Text>
                </View>
              ))}
            </ScrollView>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const listEmptyBody = useMemo(() => {
    if (loading) return null;
    if (searched && results != null && listData.length === 0) {
      return <Text style={styles.empty}>No results found.</Text>;
    }
    if (!searched) {
      return (
        <Text style={styles.emptyHint}>
          Enter a search term, choose a scope, then tap the search button. Open “Refine” to filter by year, month, or category.
        </Text>
      );
    }
    return null;
  }, [loading, searched, results, listData.length]);

  return (
    <View style={styles.screenRoot}>
      <FlatList
        data={listData}
        keyExtractor={(item, index) => `${item.type}-${(item.item as { id?: string | number }).id ?? "na"}-${index}`}
        style={styles.mainList}
        contentContainerStyle={styles.listScrollContent}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmptyBody ?? undefined}
        renderItem={renderResultItem}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: { flex: 1, backgroundColor: theme.background },
  mainList: { flex: 1 },
  listScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  searchRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  input: {
    flex: 1,
    backgroundColor: theme.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: theme.text,
    borderWidth: 1,
    borderColor: theme.border,
  },
  searchButton: {
    backgroundColor: theme.primary,
    borderRadius: 12,
    width: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  filterSummaryText: {
    fontSize: 13,
    color: theme.textMuted,
    marginBottom: 10,
    lineHeight: 18,
  },
  chips: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 4,
    paddingRight: 8,
  },
  chipsScroll: { maxHeight: 44, marginBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    marginRight: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  chipActive: { backgroundColor: theme.primary, borderColor: theme.primary },
  chipText: { color: theme.textMuted, fontSize: 13, fontWeight: "500" },
  chipTextActive: { color: theme.primaryContrast, fontWeight: "600" },
  filtersToggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  filtersToggleText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    fontWeight: "600",
    color: theme.text,
  },
  filtersChevron: { marginLeft: 8 },
  filtersCard: {
    backgroundColor: theme.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
    marginBottom: 14,
  },
  filterHint: {
    fontSize: 12,
    color: theme.textMuted,
    lineHeight: 17,
    marginBottom: 14,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.placeholder,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 8,
    marginTop: 4,
  },
  filterChipsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
    paddingBottom: 4,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.background,
    borderWidth: 1,
    borderColor: theme.border,
  },
  filterChipOn: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  filterChipTxt: { fontSize: 13, fontWeight: "600", color: theme.textMuted },
  filterChipTxtOn: { color: theme.primaryContrast },
  filterActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    gap: 12,
  },
  clearFiltersBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.background,
  },
  clearFiltersBtnText: { fontSize: 14, fontWeight: "600", color: theme.textMuted },
  applyFiltersBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: theme.primary,
  },
  applyFiltersBtnText: { fontSize: 14, fontWeight: "700", color: theme.primaryContrast },
  loadingBanner: { paddingVertical: 24, alignItems: "center", justifyContent: "center" },
  resultsHeader: { marginBottom: 10, alignItems: "flex-start" },
  resultsCount: { color: theme.text, fontSize: 16, fontWeight: "700" },
  errorText: { color: theme.placeholder, fontSize: 12, marginTop: 6, lineHeight: 16, flexWrap: "wrap" },
  countPillsScroll: { maxHeight: 52, marginTop: 8 },
  countPillsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingRight: 8 },
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    minWidth: 72,
  },
  countPillLabel: { fontSize: 10, fontWeight: "700", color: theme.placeholder, textTransform: "uppercase", letterSpacing: 0.4 },
  countPillValue: { fontSize: 16, fontWeight: "700", color: theme.primary, marginTop: 2 },
  resultIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: theme.background,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.border,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: theme.surface,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.border,
    gap: 12,
  },
  resultContent: { flex: 1 },
  resultTitle: { color: theme.text, fontSize: 15, fontWeight: "500" },
  resultType: { color: theme.placeholder, fontSize: 12, marginTop: 2 },
  empty: { color: theme.placeholder, textAlign: "center", marginTop: 16, paddingHorizontal: 8 },
  emptyHint: {
    color: theme.textMuted,
    textAlign: "center",
    marginTop: 12,
    paddingHorizontal: 12,
    lineHeight: 20,
    fontSize: 14,
  },
});
