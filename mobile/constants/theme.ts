/**
 * App theme: NASS Library burgundy and warm off-white.
 * Single fixed theme (no dark/light mode toggle).
 */
export const theme = {
  /** Main background (warm off-white) */
  background: "#faf7f2",
  /** Cards, surfaces, inputs (white) */
  surface: "#ffffff",
  /** Borders, dividers */
  border: "#e8d4d4",
  /** Primary accent – buttons, links, icons */
  primary: "#6b0000",
  /** Primary pressed / darker */
  primaryDark: "#520000",
  /** Primary text (dark brown) */
  text: "#2c1810",
  /** Secondary/muted text (medium brown) */
  textMuted: "#5c4033",
  /** Placeholder text */
  placeholder: "#8b7355",
  /** Text on primary buttons (white) */
  primaryContrast: "#ffffff",
  /** Destructive (e.g. logout text) */
  destructive: "#c44c38",
  /** Loading spinner, active states */
  accent: "#6b0000",
} as const;
