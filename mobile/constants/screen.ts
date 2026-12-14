import { Dimensions, Platform } from "react-native";

/**
 * On iOS, scroll views often get zero height when the container only uses minHeight,
 * so we force an explicit height to give FlatList/ScrollView a proper frame.
 *
 * On Android, forcing a height (or minHeight) equal to the full window height makes the
 * ScrollView's own frame taller than its tab scene, so the bottom gets pushed behind the
 * tab bar and clipped — leaving the last rows of content unreachable. A plain flex:1
 * ScrollView already scrolls correctly on Android, so we apply no extra sizing there.
 */
export function getScrollContainerStyle(): { height?: number; minHeight?: number } {
  if (Platform.OS !== "ios") {
    return {};
  }
  const h = Dimensions.get("window").height;
  return { height: h };
}
