import { Platform, Text } from "react-native";
import { Tabs } from "expo-router";
import { theme } from "@/constants/theme";

// On iOS, tab content can get zero height from flex; absolute fill forces a proper frame so scroll views work.
const tabContentStyle =
  Platform.OS === "ios"
    ? { flex: 1, position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 }
    : { flex: 1 };

// Use emoji for tab icons so they always show on EAS/Android when the icon font may not load
function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.6 }}>
      {emoji}
    </Text>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        contentStyle: tabContentStyle,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Latest News",
          tabBarIcon: ({ focused }) => <TabIcon emoji="📰" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="e-library"
        options={{
          title: "E-Library",
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon emoji="📚" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="bill-tracker"
        options={{
          title: "Bill Tracker",
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon emoji="📄" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          headerShown: true,
          tabBarIcon: ({ focused }) => <TabIcon emoji="☰" focused={focused} />,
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
        name="profile"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
