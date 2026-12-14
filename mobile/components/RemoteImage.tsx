import { Image, type ImageProps } from "expo-image";
import { PixelRatio, StyleSheet, type ImageStyle, type StyleProp } from "react-native";

type RemoteImageProps = Omit<ImageProps, "source"> & {
  uri: string;
  /** Display width in layout points; improves Android downsampling when set. */
  width?: number;
  /** Display height in layout points; improves Android downsampling when set. */
  height?: number;
  /** Use RGB565 on Android for small thumbnails (avatars, list rows). */
  compact?: boolean;
};

function pointsToPixels(points?: number): number | undefined {
  if (points == null || points <= 0) return undefined;
  return Math.ceil(points * PixelRatio.get());
}

function sizeFromStyle(style: StyleProp<ImageStyle>): { width?: number; height?: number } {
  const flat = StyleSheet.flatten(style);
  if (!flat) return {};
  return {
    width: typeof flat.width === "number" ? flat.width : undefined,
    height: typeof flat.height === "number" ? flat.height : undefined,
  };
}

/**
 * Network image with Glide/Fresco downsampling, disk+memory cache, and list recycling.
 * Use this instead of React Native Image or raw fetch/decode for remote URLs.
 */
export function RemoteImage({
  uri,
  width,
  height,
  compact = false,
  cachePolicy = "memory-disk",
  allowDownscaling = true,
  style,
  ...rest
}: RemoteImageProps) {
  const fromStyle = sizeFromStyle(style);
  const wPx = pointsToPixels(width ?? fromStyle.width);
  const hPx = pointsToPixels(height ?? fromStyle.height);

  return (
    <Image
      source={{
        uri,
        width: wPx,
        height: hPx,
        isAnimated: false,
      }}
      cachePolicy={cachePolicy}
      allowDownscaling={allowDownscaling}
      recyclingKey={uri}
      decodeFormat={compact ? "rgb" : "argb"}
      transition={150}
      style={style}
      {...rest}
    />
  );
}
