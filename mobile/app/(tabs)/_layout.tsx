import { Platform, Text, View, StyleSheet } from "react-native";
import { Tabs } from "expo-router";
import { theme } from "@/constants/theme";

// On iOS, tab content can get zero height from flex; absolute fill forces a proper frame so scroll views work.
const tabContentStyle =
  Platform.OS === "ios"
    ? { flex: 1, position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 }
    : { flex: 1 };

// Use plain text (ASCII) for tab icons so iOS never shows question-mark glyphs
function TabIcon({ iconChar, focused }: { iconChar: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.6 }}>
      {iconChar}
    </Text>
  );
}

/** Three bars — no icon font; works in EAS/production where Ionicons may not render yet. */
function HamburgerTabIcon({ focused }: { focused: boolean }) {
  const barColor = focused ? theme.primary : theme.textMuted;
  return (
    <View style={hamburgerStyles.wrap} accessibilityRole="image" accessibilityLabel="More menu">
      <View style={[hamburgerStyles.bar, { backgroundColor: barColor }]} />
      <View style={[hamburgerStyles.bar, { backgroundColor: barColor }]} />
      <View style={[hamburgerStyles.bar, { backgroundColor: barColor }]} />
    </View>
  );
}

const hamburgerStyles = StyleSheet.create({
  wrap: { width: 22, height: 18, justifyContent: "space-between", paddingVertical: 1 },
  bar: { height: 2, borderRadius: 1, width: "100%" },
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        // `sceneStyle` is the supported option for styling the screen-content wrapper in bottom tabs.
        // This keeps iOS tab screens from ending up with zero height so ScrollView works.
        sceneStyle: tabContentStyle,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Latest News",
          tabBarIcon: ({ focused }) => <TabIcon iconChar="N" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="e-library"
        options={{
          title: "E-Library",
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon iconChar="E" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="bill-tracker"
        options={{
          title: "Bill Tracker",
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon iconChar="B" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more/index"
        options={{
          title: "More",
          headerShown: true,
          tabBarIcon: ({ focused }) => <HamburgerTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="news"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="faqs"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="privacy"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
