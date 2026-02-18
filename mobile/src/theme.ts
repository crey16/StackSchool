// ============================================================
// StackSchool — Poker-Clean Design System (Phase 11)
// ============================================================

export const colors = {
  // === Backgrounds (layered dark felt) ===
  felt: "#040c15",           // absolute deepest — use for root bg
  bg: "#06101e",             // primary background
  surface: "#0c1929",        // card/panel surface
  surfaceElevated: "#112238", // elevated card
  surfaceHigh: "#172d47",    // highest surface (inputs, active)
  surfaceGlass: "#0f1f33",   // subtle glass panels

  // === Borders ===
  border: "#1a2e4a",
  borderStrong: "#243f62",
  borderGlass: "#1c3358",

  // === Primary Green (Casino Emerald) ===
  green: "#20c05a",
  greenDark: "#16a34a",
  greenMuted: "#091f14",
  greenText: "#7ee8a2",
  greenSubtle: "#132a1c",
  greenGlow: "rgba(32,192,90,0.18)",

  // === Accent Gold (XP / Streaks) ===
  gold: "#c5973a",
  goldDark: "#a07a22",
  goldMuted: "#1c1200",
  goldText: "#e3c06c",
  goldSubtle: "#251900",

  // === Feedback Red ===
  red: "#e84040",
  redMuted: "#260b0b",
  redText: "#f99090",
  redSubtle: "#1a0707",

  // === Legacy accent keys (kept for compat) ===
  yellow: "#facc15",
  blue: "#3b82f6",
  blueMuted: "#1a3060",
  blueText: "#93c5fd",
  purple: "#8b5cf6",
  purpleMuted: "#2a0e60",
  purpleText: "#c4b5fd",
  amber: "#f59e0b",
  amberMuted: "#2e1800",
  amberText: "#fbbf24",

  // === Text Hierarchy ===
  text: "#eef2f8",
  textSecondary: "#c0cfdf",
  textMuted: "#7d97b5",
  textDim: "#4e6880",

  white: "#ffffff",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const typography = {
  h1: { fontSize: 30, fontWeight: "800" as const, lineHeight: 38, letterSpacing: -0.8 },
  h2: { fontSize: 22, fontWeight: "700" as const, lineHeight: 30, letterSpacing: -0.4 },
  h3: { fontSize: 18, fontWeight: "600" as const, lineHeight: 26 },
  title: { fontSize: 16, fontWeight: "700" as const, lineHeight: 22 },
  bodyLarge: { fontSize: 17, fontWeight: "400" as const, lineHeight: 27 },
  body: { fontSize: 15, fontWeight: "400" as const, lineHeight: 23 },
  bodyMed: { fontSize: 15, fontWeight: "500" as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: "400" as const, lineHeight: 18 },
  label: { fontSize: 11, fontWeight: "700" as const, lineHeight: 14, letterSpacing: 0.6 },
  micro: { fontSize: 10, fontWeight: "700" as const, lineHeight: 13, letterSpacing: 0.8 },
};

export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.28,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
    elevation: 5,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.48,
    shadowRadius: 18,
    elevation: 10,
  },
  glow: {
    shadowColor: "#20c05a",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  gold: {
    shadowColor: "#c5973a",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
};
