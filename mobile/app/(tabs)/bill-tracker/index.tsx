import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { theme } from "@/constants/theme";

const options = [
  { title: "Bills", description: "Browse and track bills", iconChar: "B", route: "/(tabs)/bill-tracker/bills" },
  { title: "Members", description: "Senate and House members", iconChar: "M", route: "/(tabs)/bill-tracker/members" },
  { title: "Assemblies", description: "Assembly sessions", iconChar: "A", route: "/(tabs)/bill-tracker/assemblies" },
];

export default function BillTrackerScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.searchCta}
        onPress={() =>
          router.push({ pathname: "/(tabs)/search", params: { scope: "billtracker" } })
        }
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Open advanced Bill Tracker search"
      >
        <Ionicons name="search-outline" size={22} color={theme.textMuted} />
        <Text style={styles.searchCtaText}>Search bills, members, assemblies…</Text>
        <Ionicons name="chevron-forward" size={20} color={theme.placeholder} />
      </TouchableOpacity>
      <Text style={styles.subtitle}>Choose what to explore</Text>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt.route}
          style={styles.card}
          onPress={() => router.push(opt.route as any)}
          activeOpacity={0.8}
        >
          <View style={styles.iconWrap}>
            <Text style={styles.iconEmoji}>{opt.iconChar}</Text>
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{opt.title}</Text>
            <Text style={styles.cardDesc}>{opt.description}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 24 },
  searchCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: theme.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  searchCtaText: { flex: 1, fontSize: 16, color: theme.textMuted },
  subtitle: { fontSize: 14, color: theme.textMuted, marginBottom: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.border,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  iconEmoji: { fontSize: 26 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  cardDesc: { fontSize: 13, color: theme.textMuted, marginTop: 2 },
  chevron: { fontSize: 24, color: theme.placeholder, fontWeight: "300" },
});
