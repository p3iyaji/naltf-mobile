import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/theme";
import { SearchBar } from "@/components/SearchBar";

const CARD_OPTIONS = [
  {
    title: "Visit the library",
    description: "Register for a physical visit & browse shelf holdings",
    icon: "library" as const,
    iconChar: "V",
    route: "/(tabs)/e-library/library-visit",
  },
  { title: "Categories", description: "Browse by category", icon: "folder-open" as const, iconChar: "C", route: "/(tabs)/e-library/categories" },
  { title: "Resources", description: "All library resources", icon: "library" as const, iconChar: "R", route: "/(tabs)/e-library/resources" },
  { title: "Reading List", description: "Your saved items", icon: "bookmark" as const, iconChar: "L", route: "/(tabs)/e-library/reading-list" },
];

export default function ELibraryScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <SearchBar placeholder="Search E-Library, FAQs…" navigateScope="library" />
      </View>
      <TouchableOpacity
        style={styles.visitBanner}
        onPress={() => router.push("/(tabs)/e-library/library-visit")}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Physical library visit registration"
      >
        <Text style={styles.visitBannerTitle}>Physical library visit</Text>
        <Text style={styles.visitBannerDesc}>Register to visit in person · Preview catalog holdings</Text>
        <Text style={styles.visitBannerCta}>Open registration →</Text>
      </TouchableOpacity>
      <Text style={styles.subtitle}>Choose what to explore</Text>
      {CARD_OPTIONS.map((opt) => (
        <TouchableOpacity
          key={opt.route}
          style={[styles.card, opt.route === "/(tabs)/e-library/library-visit" ? styles.cardHighlight : null]}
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
  searchWrap: { marginBottom: 16 },
  visitBanner: {
    backgroundColor: theme.primary,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: theme.primary,
  },
  visitBannerTitle: { fontSize: 18, fontWeight: "700", color: theme.primaryContrast },
  visitBannerDesc: { fontSize: 14, color: theme.primaryContrast, opacity: 0.95, marginTop: 6, lineHeight: 20 },
  visitBannerCta: { fontSize: 15, fontWeight: "600", color: theme.primaryContrast, marginTop: 10 },
  subtitle: {
    fontSize: 14,
    color: theme.textMuted,
    marginBottom: 20,
  },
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
  cardHighlight: {
    borderColor: theme.primary,
    borderWidth: 2,
    backgroundColor: theme.surface,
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
  chevron: { fontSize: 24, color: theme.placeholder, fontWeight: "300" },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  cardDesc: { fontSize: 13, color: theme.textMuted, marginTop: 2 },
});
