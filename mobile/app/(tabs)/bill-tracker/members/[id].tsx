import { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { RemoteImage } from "@/components/RemoteImage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { billTrackerApi } from "@/lib/api/endpoints";
import { theme } from "@/constants/theme";
import { getImageUrl } from "@/constants/env";
import { stripHtml } from "@/lib/utils/text";
import { BackToSearchBar } from "@/components/BackToSearchBar";
import type { Member } from "@/types/api";

function normalizeMemberId(raw: string | string[] | number | undefined): string | undefined {
  if (raw == null) return undefined;
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (s === "" || s === undefined) return undefined;
  try {
    return decodeURIComponent(String(s)).trim();
  } catch {
    return String(s).trim();
  }
}

/** Unwrap Bill Tracker / Nass API shapes: { data: {...} }, { member: {...} } */
function unwrapMemberPayload(data: unknown): Record<string, unknown> | null {
  if (data == null || typeof data !== "object" || Array.isArray(data)) return null;
  let o = data as Record<string, unknown>;
  if (o.data && typeof o.data === "object" && !Array.isArray(o.data)) {
    o = o.data as Record<string, unknown>;
  }
  if (o.member && typeof o.member === "object" && !Array.isArray(o.member)) {
    return o.member as Record<string, unknown>;
  }
  if (o.Member && typeof o.Member === "object" && !Array.isArray(o.Member)) {
    return o.Member as Record<string, unknown>;
  }
  return o;
}

function coerceMemberFromApi(raw: unknown): Member | null {
  const o = unwrapMemberPayload(raw);
  if (!o) return null;
  const id =
    o.id ??
    o.Id ??
    o.externalId ??
    o.external_id ??
    o._id ??
    o.memberId ??
    o.member_id ??
    o.personId ??
    o.person_id ??
    o.uuid;
  const name =
    o.name ??
    o.Name ??
    o.fullName ??
    o.full_name ??
    o.title;
  if (id == null && name == null) return null;
  return {
    id: id != null ? String(id) : "",
    name: name != null ? String(name) : "Member",
    party: (o.party ?? o.Party) as string | undefined,
    district: (o.district ?? o.District) as string | undefined,
    state: (o.state ?? o.State) as string | undefined,
    constituency: (o.constituency ?? o.Constituency) as string | undefined,
    chamber: (o.chamber ?? o.Chamber) as string | undefined,
    position: (o.position ?? o.Position) as string | undefined,
    gender: (o.gender ?? o.Gender) as string | undefined,
    isActive: typeof o.isActive === "boolean" ? o.isActive : undefined,
    biography: (o.biography ?? o.Biography ?? o.bio) as string | undefined,
    email: (o.email ?? o.Email) as string | undefined,
    phone: (o.phone ?? o.Phone) as string | undefined,
    imageUrl: (o.imageUrl ?? o.image_url ?? o.ImageUrl ?? o.photo) as string | undefined,
    assemblyId: (o.assemblyId ?? o.assembly_id) as string | undefined,
  };
}

function idsMatch(want: string, candidate: unknown): boolean {
  const a = want.trim();
  const b = candidate == null ? "" : String(candidate).trim();
  if (a === b) return true;
  if (a !== "" && b !== "" && Number.isFinite(Number(a)) && Number.isFinite(Number(b)) && Number(a) === Number(b)) {
    return true;
  }
  return false;
}

function extractMembersArrayFromListResponse(res: unknown): unknown[] {
  const body = res as { data?: unknown };
  const d = body.data;
  if (Array.isArray(d)) return d;
  if (d && typeof d === "object" && !Array.isArray(d)) {
    const obj = d as Record<string, unknown>;
    if (Array.isArray(obj.members)) return obj.members;
    if (Array.isArray(obj.data)) return obj.data;
  }
  return [];
}

function findMemberInList(list: unknown[], wantId: string): Member | null {
  const idKeys = [
    "id",
    "Id",
    "externalId",
    "external_id",
    "_id",
    "memberId",
    "member_id",
    "personId",
    "person_id",
    "uuid",
  ] as const;
  for (const raw of list) {
    const m = coerceMemberFromApi(raw);
    if (!m) continue;
    const o = unwrapMemberPayload(raw);
    if (!o) continue;
    for (const k of idKeys) {
      if (idsMatch(wantId, o[k])) return m;
    }
    if (m.id && idsMatch(wantId, m.id)) return m;
  }
  return null;
}

export default function MemberDetailScreen() {
  const insets = useSafeAreaInsets();
  const idParam = useLocalSearchParams().id as string | string[] | number | undefined;
  const memberId = useMemo(() => normalizeMemberId(idParam), [idParam]);
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!memberId) {
      setMember(null);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const res = await billTrackerApi.member(memberId);
      const row = (res as { data?: unknown }).data;
      let next = coerceMemberFromApi(row);
      if (!next) {
        const listRes = await billTrackerApi.members({ limit: 5000, page: 1 });
        next = findMemberInList(extractMembersArrayFromListResponse(listRes), memberId);
      }
      setMember(next);
    } catch {
      try {
        const listRes = await billTrackerApi.members({ limit: 5000, page: 1 });
        setMember(findMemberInList(extractMembersArrayFromListResponse(listRes), memberId));
      } catch {
        setMember(null);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [memberId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  if (!member) {
    return (
      <View style={styles.centered}>
        <Text style={styles.empty}>Member not found.</Text>
      </View>
    );
  }

  const contentBottom =
    Math.max(insets.bottom, 12) + 48;

  return (
    <View style={styles.screen}>
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingBottom: contentBottom }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.accent} />}
    >
      <BackToSearchBar />
      {member.imageUrl ? (
        <View style={styles.headerImageWrap}>
          <RemoteImage
            uri={getImageUrl(member.imageUrl)!}
            style={styles.headerImage}
            contentFit="contain"
          />
        </View>
      ) : null}
      <Text style={styles.title}>{stripHtml(member.name)}</Text>
      {member.position ? <Text style={styles.subtitle}>{stripHtml(member.position)}</Text> : null}
      {member.party ? <><Text style={styles.label}>Party</Text><Text style={styles.value}>{stripHtml(member.party)}</Text></> : null}
      {member.chamber ? <><Text style={styles.label}>Chamber</Text><Text style={styles.value}>{stripHtml(member.chamber)}</Text></> : null}
      {member.state ? <><Text style={styles.label}>State</Text><Text style={styles.value}>{stripHtml(member.state)}</Text></> : null}
      {member.constituency ? <><Text style={styles.label}>Constituency</Text><Text style={styles.value}>{stripHtml(member.constituency)}</Text></> : null}
      {member.district ? <><Text style={styles.label}>District</Text><Text style={styles.value}>{stripHtml(member.district)}</Text></> : null}
      {member.biography ? <><Text style={styles.label}>Biography</Text><Text style={styles.value}>{stripHtml(member.biography)}</Text></> : null}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  scroll: { flex: 1 },
  content: { padding: 20 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: theme.background },
  headerImageWrap: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    marginBottom: 14,
    marginLeft: 5,
    marginRight: 5,
    backgroundColor: theme.background,
    overflow: "hidden",
  },
  headerImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    margin: 5,
  },
  title: { fontSize: 22, fontWeight: "700", color: theme.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: theme.textMuted, marginBottom: 16 },
  label: { fontSize: 12, color: theme.textMuted, marginTop: 12, marginBottom: 4 },
  value: { fontSize: 14, color: theme.text },
  empty: { color: theme.placeholder },
});
