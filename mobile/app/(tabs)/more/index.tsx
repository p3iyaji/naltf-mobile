import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "@/constants/theme";
import { SearchBar } from "@/components/SearchBar";

const items = [
  {
    title: "Visit the library",
    subtitle: "Register for a physical visit at the library",
    icon: "library-visit" as const,
    route: "/(tabs)/e-library/library-visit",
  },
  { title: "Search", subtitle: "Search across E-Library and more", icon: "search" as const, route: "/(tabs)/search" },
  { title: "FAQs", subtitle: "Frequently asked questions", icon: "help-circle" as const, route: "/(tabs)/faqs" },
  { title: "Privacy Policy", subtitle: "How we collect and use your data", icon: "privacy" as const, route: "/(tabs)/privacy" },
  { title: "Profile", subtitle: "Account and settings", icon: "person" as const, route: "/(tabs)/profile" },
];

function emojiForIconName(name: string): string {
  switch (name) {
    case "search":
      return "S";
    case "help-circle":
      return "F";
    case "person":
      return "P";
    case "privacy":
      return "I";
    case "library-visit":
      return "V";
    default:
      return "?";
  }
}

export default function MoreScreen() {
  const router = useRouter();

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.searchWrap}>
        <SearchBar />
      </View>
      <Text style={styles.title}>More</Text>
      <Text style={styles.subtitle}>Library visits, search, FAQs, privacy, and your profile</Text>
      {items.map((item) => (
        <TouchableOpacity
          key={item.route}
          style={styles.card}
          onPress={() => router.push(item.route as any)}
          activeOpacity={0.8}
        >
          <View style={styles.iconWrap}>
            <Text style={styles.iconEmoji}>{emojiForIconName(item.icon)}</Text>
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardDesc}>{item.subtitle}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: theme.background },
  container: { flexGrow: 1, padding: 20, paddingBottom: 32 },
  searchWrap: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: "700", color: theme.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: theme.textMuted, marginBottom: 24 },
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
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: theme.border,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  iconEmoji: { fontSize: 22 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  cardDesc: { fontSize: 13, color: theme.textMuted, marginTop: 2 },
  chevron: { fontSize: 24, color: theme.placeholder, fontWeight: "300" },
});
