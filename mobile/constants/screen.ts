import { Dimensions, Platform } from "react-native";

/**
 * On iOS, scroll views often get zero height when the container only uses minHeight.
 * Using explicit height for the container forces a proper frame so FlatList/ScrollView can scroll.
 */
export function getScrollContainerStyle(): { height?: number; minHeight?: number } {
  const h = Dimensions.get("window").height;
  return Platform.OS === "ios" ? { height: h } : { minHeight: h };
}
