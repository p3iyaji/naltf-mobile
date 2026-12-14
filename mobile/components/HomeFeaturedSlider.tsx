import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  FlatList,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import { RemoteImage } from "@/components/RemoteImage";
import { theme } from "@/constants/theme";
import { getImageUrl } from "@/constants/env";
import { stripHtml } from "@/lib/utils/text";
import type { AppPromoAd, AppUpcomingEvent } from "@/types/api";

const MAX_EVENTS = 6;
/** Time each slide stays visible before auto-advancing */
const AUTO_ADVANCE_MS = 6000;
const TEXT_REGION_HEIGHT = 124;
const FOOTER_REGION_HEIGHT = 58;

type Slide =
  | { kind: "ad"; key: string; ad: AppPromoAd }
  | { kind: "event"; key: string; event: AppUpcomingEvent };

function formatEventRange(starts: string, ends?: string | null) {
  try {
    const s = new Date(starts);
    if (isNaN(s.getTime())) return starts;
    const opt: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };
    const startStr = s.toLocaleString(undefined, opt);
    if (!ends) return startStr;
    const e = new Date(ends);
    if (isNaN(e.getTime())) return startStr;
    return `${startStr} – ${e.toLocaleString(undefined, opt)}`;
  } catch {
    return starts;
  }
}

type Props = {
  ads: AppPromoAd[];
  events: AppUpcomingEvent[];
  registeredEventIds: Set<number>;
  onPressRegister: (event: AppUpcomingEvent) => void;
};

export function HomeFeaturedSlider({ ads, events, registeredEventIds, onPressRegister }: Props) {
  const [containerW, setContainerW] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<FlatList<Slide>>(null);
  const activeIndexRef = useRef(0);
  const containerWRef = useRef(0);
  const autoplayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resumeAfterInteractionRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slides = useMemo<Slide[]>(() => {
    const out: Slide[] = [];
    for (const ad of ads) {
      out.push({ kind: "ad", key: `ad-${ad.id}`, ad });
    }
    for (const event of events.slice(0, MAX_EVENTS)) {
      out.push({ kind: "event", key: `ev-${event.id}`, event });
    }
    return out;
  }, [ads, events]);

  const slidesFingerprint = useMemo(() => slides.map((s) => s.key).join("|"), [slides]);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0) {
      setContainerW(w);
      containerWRef.current = w;
    }
  }, []);

  const imageBoxHeight =
    containerW > 0 ? Math.min(Math.round(containerW * 0.5), 210) : 200;
  const listHeight = imageBoxHeight + TEXT_REGION_HEIGHT + FOOTER_REGION_HEIGHT;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const idx = viewableItems[0]?.index;
      if (idx != null) {
        activeIndexRef.current = idx;
        setActiveIndex(idx);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 65 }).current;

  const clearAutoplay = useCallback(() => {
    if (autoplayRef.current != null) {
      clearInterval(autoplayRef.current);
      autoplayRef.current = null;
    }
  }, []);

  const startAutoplay = useCallback(() => {
    clearAutoplay();
    if (slides.length <= 1) return;
    const w = containerWRef.current;
    if (w <= 0) return;
    autoplayRef.current = setInterval(() => {
      const next = (activeIndexRef.current + 1) % slides.length;
      listRef.current?.scrollToOffset({ offset: next * w, animated: true });
    }, AUTO_ADVANCE_MS);
  }, [clearAutoplay, slides.length]);

  useEffect(() => {
    if (resumeAfterInteractionRef.current != null) {
      clearTimeout(resumeAfterInteractionRef.current);
      resumeAfterInteractionRef.current = null;
    }
    activeIndexRef.current = 0;
    setActiveIndex(0);
    const w = containerWRef.current;
    if (w > 0) {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [slidesFingerprint]);

  useEffect(() => {
    if (slides.length <= 1 || containerW <= 0) {
      clearAutoplay();
      return;
    }
    startAutoplay();
    return clearAutoplay;
  }, [slides.length, containerW, slidesFingerprint, startAutoplay, clearAutoplay]);

  const pauseAutoplayForInteraction = useCallback(() => {
    clearAutoplay();
    if (resumeAfterInteractionRef.current != null) {
      clearTimeout(resumeAfterInteractionRef.current);
    }
    resumeAfterInteractionRef.current = setTimeout(() => {
      resumeAfterInteractionRef.current = null;
      startAutoplay();
    }, AUTO_ADVANCE_MS);
  }, [clearAutoplay, startAutoplay]);

  useEffect(() => {
    return () => {
      clearAutoplay();
      if (resumeAfterInteractionRef.current != null) {
        clearTimeout(resumeAfterInteractionRef.current);
      }
    };
  }, [clearAutoplay]);

  const onScrollBeginDrag = useCallback(() => {
    pauseAutoplayForInteraction();
  }, [pauseAutoplayForInteraction]);

  const onMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const w = containerWRef.current;
      if (w <= 0) return;
      const x = e.nativeEvent.contentOffset.x;
      const idx = Math.round(x / w);
      const bounded = Math.max(0, Math.min(slides.length - 1, idx));
      activeIndexRef.current = bounded;
      setActiveIndex(bounded);
      pauseAutoplayForInteraction();
    },
    [slides.length, pauseAutoplayForInteraction]
  );

  if (slides.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      <Text style={styles.sectionTitle}>Featured & events</Text>
      {containerW > 0 ? (
        <>
          <FlatList
            ref={listRef}
            data={slides}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            decelerationRate="fast"
            keyExtractor={(item) => item.key}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            onScrollBeginDrag={onScrollBeginDrag}
            onMomentumScrollEnd={onMomentumScrollEnd}
            style={{ width: containerW, height: listHeight }}
            getItemLayout={(_, index) => ({
              length: containerW,
              offset: containerW * index,
              index,
            })}
            renderItem={({ item }) => {
              if (item.kind === "ad") {
                const ad = item.ad;
                const img = getImageUrl(ad.image_url);
                const open = () => {
                  if (ad.link_url) Linking.openURL(ad.link_url).catch(() => {});
                };
                return (
                  <View style={[styles.slide, { width: containerW, height: listHeight }]}>
                    <View style={[styles.cardShell, { height: listHeight }]}>
                      <TouchableOpacity
                        style={styles.mediaTap}
                        onPress={open}
                        activeOpacity={ad.link_url ? 0.85 : 1}
                        disabled={!ad.link_url}
                      >
                        {img ? (
                          <RemoteImage
                            uri={img}
                            width={containerW}
                            height={imageBoxHeight}
                            style={[styles.mediaImage, { height: imageBoxHeight }]}
                            contentFit="cover"
                          />
                        ) : (
                          <View style={[styles.mediaPlaceholder, { height: imageBoxHeight }]} />
                        )}
                      </TouchableOpacity>
                      <View style={[styles.textRegion, { height: TEXT_REGION_HEIGHT }]}>
                        <Text style={styles.adTitle} numberOfLines={2}>
                          {stripHtml(ad.title)}
                        </Text>
                        {ad.body ? (
                          <Text style={styles.adBodyText} numberOfLines={3}>
                            {stripHtml(ad.body)}
                          </Text>
                        ) : null}
                      </View>
                      <View style={[styles.footerRegion, { height: FOOTER_REGION_HEIGHT }]}>
                        {ad.link_url ? (
                          <TouchableOpacity style={styles.footerPrimaryBtn} onPress={open} activeOpacity={0.85}>
                            <Text style={styles.footerPrimaryBtnText}>Open link</Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={styles.footerSpacer} />
                        )}
                      </View>
                    </View>
                  </View>
                );
              }

              const ev = item.event;
              const openLink = () => {
                if (ev.link_url) Linking.openURL(ev.link_url).catch(() => {});
              };
              const registered = registeredEventIds.has(ev.id);
              return (
                <View style={[styles.slide, { width: containerW, height: listHeight }]}>
                  <View style={[styles.cardShell, { height: listHeight }]}>
                    <TouchableOpacity
                      style={styles.mediaTap}
                      onPress={openLink}
                      activeOpacity={ev.link_url ? 0.85 : 1}
                      disabled={!ev.link_url}
                    >
                      {getImageUrl(ev.image_url) ? (
                        <RemoteImage
                          uri={getImageUrl(ev.image_url)!}
                          width={containerW}
                          height={imageBoxHeight}
                          style={[styles.mediaImage, { height: imageBoxHeight }]}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={[styles.mediaPlaceholder, { height: imageBoxHeight }]} />
                      )}
                    </TouchableOpacity>
                    <View style={[styles.textRegion, { height: TEXT_REGION_HEIGHT }]}>
                      <Text style={styles.eventTitle} numberOfLines={2}>
                        {stripHtml(ev.title)}
                      </Text>
                      <Text style={styles.eventWhen} numberOfLines={1}>
                        {formatEventRange(ev.event_starts_at, ev.event_ends_at)}
                      </Text>
                      {ev.location ? (
                        <Text style={styles.eventMeta} numberOfLines={1}>
                          {stripHtml(ev.location)}
                        </Text>
                      ) : null}
                      {ev.description ? (
                        <Text style={styles.eventDesc} numberOfLines={2}>
                          {stripHtml(ev.description)}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[styles.footerRegion, { height: FOOTER_REGION_HEIGHT }]}>
                      <View style={styles.eventActions}>
                        {registered ? (
                          <View style={styles.registeredPill}>
                            <Text style={styles.registeredPillText}>Registered</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.registerBtn}
                            onPress={() => onPressRegister(ev)}
                            activeOpacity={0.85}
                          >
                            <Text style={styles.registerBtnText}>Register</Text>
                          </TouchableOpacity>
                        )}
                        {ev.link_url ? (
                          <TouchableOpacity style={styles.linkBtn} onPress={openLink} activeOpacity={0.8}>
                            <Text style={styles.linkBtnText} numberOfLines={1}>
                              More info
                            </Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                  </View>
                </View>
              );
            }}
          />
          {slides.length > 1 ? (
            <View style={styles.dotsRow}>
              {slides.map((s, i) => (
                <View
                  key={s.key}
                  style={[styles.dot, i === activeIndex && styles.dotActive]}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative", width: "100%", alignSelf: "stretch", marginBottom: 8 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.textMuted,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  slide: {
    alignItems: "stretch",
    justifyContent: "flex-start",
  },
  cardShell: {
    backgroundColor: theme.surface,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.border,
    alignSelf: "stretch",
  },
  mediaTap: { alignSelf: "stretch" },
  mediaImage: { width: "100%", backgroundColor: theme.border },
  mediaPlaceholder: { width: "100%", backgroundColor: theme.border },
  textRegion: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
  },
  adTitle: { fontSize: 15, fontWeight: "600", color: theme.text },
  adBodyText: { fontSize: 13, color: theme.textMuted, marginTop: 4, lineHeight: 18 },
  eventTitle: { fontSize: 15, fontWeight: "600", color: theme.text },
  eventWhen: { fontSize: 12, color: theme.accent, marginTop: 4 },
  eventMeta: { fontSize: 12, color: theme.textMuted, marginTop: 2 },
  eventDesc: { fontSize: 13, color: theme.textMuted, marginTop: 4, lineHeight: 18 },
  footerRegion: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.background,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  footerSpacer: { flex: 1 },
  footerPrimaryBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: theme.primary,
  },
  footerPrimaryBtnText: { color: theme.primaryContrast, fontSize: 14, fontWeight: "700" },
  eventActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "nowrap",
  },
  registerBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: theme.primary,
    flexShrink: 0,
  },
  registerBtnText: { color: theme.primaryContrast, fontSize: 13, fontWeight: "700" },
  registeredPill: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: theme.border,
    flexShrink: 0,
  },
  registeredPillText: { color: theme.textMuted, fontSize: 12, fontWeight: "600" },
  linkBtn: { paddingVertical: 6, paddingHorizontal: 2, flexShrink: 1 },
  linkBtnText: { color: theme.accent, fontSize: 13, fontWeight: "600" },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.border,
  },
  dotActive: {
    backgroundColor: theme.accent,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
