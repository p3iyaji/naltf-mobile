import { ScrollView, View, Text, StyleSheet } from "react-native";
import { theme } from "@/constants/theme";
import { getScrollContainerStyle } from "@/constants/screen";
import {
  PRIVACY_POLICY_BLOCKS,
  PRIVACY_POLICY_DATES,
  PRIVACY_POLICY_SUBTITLE,
  PRIVACY_POLICY_TITLE,
  type PolicyBlock,
} from "@/constants/privacyPolicy";

function renderBlock(block: PolicyBlock, index: number) {
  switch (block.type) {
    case "heading":
      return (
        <Text key={index} style={styles.heading}>
          {block.text}
        </Text>
      );
    case "subheading":
      return (
        <Text key={index} style={styles.subheading}>
          {block.text}
        </Text>
      );
    case "paragraph":
      return (
        <Text key={index} style={styles.paragraph}>
          {block.text}
        </Text>
      );
    case "bullets":
      return (
        <View key={index} style={styles.bulletList}>
          {block.items.map((item, i) => (
            <View key={i} style={styles.bulletRow}>
              <Text style={styles.bulletMark}>{"\u2022"}</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
      );
    default:
      return null;
  }
}

export default function PrivacyPolicyScreen() {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, getScrollContainerStyle()]}
      showsVerticalScrollIndicator
    >
      <Text style={styles.title}>{PRIVACY_POLICY_TITLE}</Text>
      <Text style={styles.subtitle}>{PRIVACY_POLICY_SUBTITLE}</Text>
      <Text style={styles.dates}>{PRIVACY_POLICY_DATES}</Text>
      <View style={styles.divider} />
      {PRIVACY_POLICY_BLOCKS.map((block, index) => renderBlock(block, index))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: theme.background },
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "700", color: theme.text, marginBottom: 8 },
  subtitle: { fontSize: 15, fontWeight: "600", color: theme.text, marginBottom: 8, lineHeight: 22 },
  dates: { fontSize: 13, color: theme.textMuted, marginBottom: 16 },
  divider: { height: 1, backgroundColor: theme.border, marginBottom: 20 },
  heading: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.text,
    marginTop: 20,
    marginBottom: 10,
  },
  subheading: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.text,
    marginTop: 14,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 24,
    color: theme.text,
    marginBottom: 12,
  },
  bulletList: { marginBottom: 12, paddingLeft: 4 },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", marginBottom: 8 },
  bulletMark: {
    fontSize: 15,
    lineHeight: 24,
    color: theme.primary,
    width: 18,
    marginRight: 8,
  },
  bulletText: { flex: 1, fontSize: 15, lineHeight: 24, color: theme.text },
});
