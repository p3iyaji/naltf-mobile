import { Platform } from "react-native";
import { Stack } from "expo-router";
import { theme } from "@/constants/theme";

const stackContentStyle =
  Platform.OS === "ios"
    ? { flex: 1, backgroundColor: theme.background, position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 }
    : { flex: 1, backgroundColor: theme.background };

export default function FaqsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        headerBackTitle: "Back",
        contentStyle: stackContentStyle,
      }}
    >
      <Stack.Screen name="index" options={{ title: "FAQs" }} />
      <Stack.Screen name="[id]" options={{ title: "FAQ" }} />
    </Stack>
  );
}
