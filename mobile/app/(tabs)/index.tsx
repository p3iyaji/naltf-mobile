import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { RemoteImage } from "@/components/RemoteImage";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { theme } from "@/constants/theme";
import { getScrollContainerStyle } from "@/constants/screen";
import { getImageUrl } from "@/constants/env";
import { stripHtml } from "@/lib/utils/text";
import { SearchBar } from "@/components/SearchBar";
import { HomeFeaturedSlider } from "@/components/HomeFeaturedSlider";
import { EventRegistrationModal } from "@/components/EventRegistrationModal";
import { newsApi, contentApi } from "@/lib/api/endpoints";
import { getToken } from "@/store/auth";
import type { NewsPost, AppPromoAd, AppUpcomingEvent } from "@/types/api";

function formatDate(s: string | undefined) {
  if (!s) return "";
  try {
    const d = new Date(s);
    return isNaN(d.getTime()) ? s : d.toLocaleDateString(undefined, { dateStyle: "medium" });
  } catch {
    return s;
  }
}

export default function LatestNewsScreen() {
  const router = useRouter();
  const containerHeight = getScrollContainerStyle();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [ads, setAds] = useState<AppPromoAd[]>([]);
  const [events, setEvents] = useState<AppUpcomingEvent[]>([]);
  const [registeredEventIds, setRegisteredEventIds] = useState<number[]>([]);
  const [hasAuthForEvents, setHasAuthForEvents] = useState(false);
  const [regModalEvent, setRegModalEvent] = useState<AppUpcomingEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const token = await getToken();
      setHasAuthForEvents(Boolean(token));
      const regPromise =
        token != null && token !== ""
          ? contentApi.myEventRegistrations().catch(() => ({ data: { event_ids: [] as number[] } }))
          : Promise.resolve({ data: { event_ids: [] as number[] } });

      const [newsRes, adsRes, eventsRes, regRes] = await Promise.allSettled([
        newsApi.latest({ limit: 20 }),
        contentApi.ads(),
        contentApi.upcomingEvents(),
        regPromise,
      ]);
      if (newsRes.status === "fulfilled" && newsRes.value.data) setPosts(newsRes.value.data);
      else setPosts([]);
      if (adsRes.status === "fulfilled" && adsRes.value.data) setAds(adsRes.value.data);
      else setAds([]);
      if (eventsRes.status === "fulfilled") {
        const raw = eventsRes.value.data as unknown;
        const list = Array.isArray(raw) ? raw : [];
        setEvents(list as AppUpcomingEvent[]);
      } else {
        setEvents([]);
      }
      if (regRes.status === "fulfilled") {
        const ids = regRes.value.data?.event_ids;
        setRegisteredEventIds(Array.isArray(ids) ? ids : []);
      } else {
        setRegisteredEventIds([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const hasFeaturedContent = ads.length > 0 || events.length > 0;

  const listHeader = (
    <View style={styles.header}>
      <Image
        source={require("@/assets/app-logo-display.png")}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.subtitle}>Latest news & updates</Text>
      <View style={styles.searchWrap}>
        <SearchBar placeholder="Search news, library, bills…" navigateScope="global" />
        <TouchableOpacity
          style={styles.advancedSearchLink}
          onPress={() => router.push("/(tabs)/search")}
          activeOpacity={0.75}
          accessibilityRole="link"
          accessibilityLabel="Open advanced search"
        >
          <Ionicons name="options-outline" size={18} color={theme.primary} />
          <Text style={styles.advancedSearchLinkText}>Advanced search</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.placeholder} />
        </TouchableOpacity>
      </View>
      <HomeFeaturedSlider
        ads={ads}
        events={events}
        registeredEventIds={new Set(registeredEventIds)}
        onPressRegister={(ev) => setRegModalEvent(ev)}
      />
      <Text style={[styles.newsSectionTitle, hasFeaturedContent && styles.newsSectionTitleAfterFeatured]}>
        Latest news
      </Text>
    </View>
  );

  const registrationModal = (
    <EventRegistrationModal
      visible={regModalEvent != null}
      event={regModalEvent}
      hasAuthToken={hasAuthForEvents}
      onClose={() => setRegModalEvent(null)}
      onSuccess={(id) => {
        setRegisteredEventIds((prev) => [...new Set([...prev, id])]);
        setRegModalEvent(null);
      }}
    />
  );

  if (loading && posts.length === 0) {
    return (
      <View style={[styles.container, containerHeight]}>
        {registrationModal}
        {listHeader}
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, containerHeight]}>
      {registrationModal}
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        style={styles.listContainer}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No news at the moment.</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={theme.accent}
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/(tabs)/news/${item.id}`)}
            activeOpacity={0.8}
          >
            {getImageUrl(item.featured_image) ? (
              <RemoteImage
                uri={getImageUrl(item.featured_image)!}
                style={styles.cardImage}
                contentFit="cover"
                contentPosition="top"
              />
            ) : null}
            <View style={styles.cardBody}>
              <Text style={styles.cardDate}>{formatDate(item.date)}</Text>
              <Text style={styles.cardTitle} numberOfLines={2}>{stripHtml(item.title)}</Text>
              {item.excerpt ? <Text style={styles.cardExcerpt} numberOfLines={2}>{stripHtml(item.excerpt)}</Text> : null}
              {item.author ? <Text style={styles.cardAuthor}>{stripHtml(item.author)}</Text> : null}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.background },
  header: {
    position: "relative",
    width: "100%",
    alignSelf: "stretch",
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 8,
    alignItems: "center",
  },
  logo: { width: 160, height: 160, marginBottom: 12 },
  title: { fontSize: 20, fontWeight: "700", color: theme.text, marginBottom: 4 },
  subtitle: { fontSize: 13, color: theme.textMuted, textAlign: "center", marginBottom: 20 },
  searchWrap: { width: "100%", marginBottom: 12 },
  advancedSearchLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  advancedSearchLinkText: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.primary,
  },
  newsSectionTitle: {
    alignSelf: "stretch",
    fontSize: 13,
    fontWeight: "600",
    color: theme.textMuted,
    marginTop: 4,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  newsSectionTitleAfterFeatured: {
    marginTop: 12,
  },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", minHeight: 120 },
  listContainer: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    marginBottom: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.border,
  },
  cardImage: { width: "100%", aspectRatio: 16 / 9, backgroundColor: theme.border },
  cardBody: { padding: 14 },
  cardDate: { fontSize: 12, color: theme.textMuted, marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: theme.text },
  cardExcerpt: { fontSize: 13, color: theme.textMuted, marginTop: 6 },
  cardAuthor: { fontSize: 12, color: theme.placeholder, marginTop: 6 },
  emptyWrap: { padding: 24, alignItems: "center" },
  emptyText: { color: theme.textMuted },
});
