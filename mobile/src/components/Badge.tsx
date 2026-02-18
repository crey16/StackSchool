import React from "react";
import { StyleSheet, Text, View, ViewStyle } from "react-native";
import { colors, radius } from "../theme";

type BadgeVariant =
  | "concept"
  | "quiz"
  | "drill"
  | "hand"
  | "success"
  | "warn"
  | "default"
  | "daily"
  | "gold";

const VARIANTS: Record<BadgeVariant, { bg: string; text: string; border?: string }> = {
  concept: {
    bg: colors.blueMuted,
    text: colors.blueText,
    border: "#1e3d70",
  },
  quiz: {
    bg: colors.amberMuted,
    text: colors.amberText,
    border: "#3d2800",
  },
  drill: {
    bg: colors.purpleMuted,
    text: colors.purpleText,
    border: "#3a166e",
  },
  hand: {
    bg: "#2e0000",
    text: "#f99090",
    border: "#4a1010",
  },
  success: {
    bg: colors.greenMuted,
    text: colors.greenText,
    border: colors.greenSubtle,
  },
  warn: {
    bg: "#2e1800",
    text: "#fcd34d",
    border: "#3d2200",
  },
  daily: {
    bg: colors.goldMuted,
    text: colors.goldText,
    border: colors.goldSubtle,
  },
  gold: {
    bg: colors.goldMuted,
    text: colors.goldText,
    border: colors.goldSubtle,
  },
  default: {
    bg: colors.surfaceElevated,
    text: colors.textMuted,
    border: colors.border,
  },
};

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
  size?: "sm" | "md";
}

export function Badge({ label, variant = "default", style, size = "sm" }: BadgeProps) {
  const { bg, text, border } = VARIANTS[variant];
  return (
    <View
      style={[
        styles.badge,
        size === "md" && styles.badgeMd,
        {
          backgroundColor: bg,
          borderColor: border ?? bg,
        },
        style,
      ]}
    >
      <Text style={[styles.text, size === "md" && styles.textMd, { color: text }]}>
        {label}
      </Text>
    </View>
  );
}

export function lessonTypeToBadgeVariant(type: string): BadgeVariant {
  switch (type) {
    case "concept": return "concept";
    case "quiz": return "quiz";
    case "drill": return "drill";
    case "micro_hand": return "hand";
    default: return "default";
  }
}

export function lessonTypeLabel(type: string): string {
  switch (type) {
    case "concept": return "Concept";
    case "quiz": return "Quiz";
    case "drill": return "Drill";
    case "micro_hand": return "Hand";
    default: return type;
  }
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: "flex-start",
  },
  badgeMd: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.md,
  },
  text: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  textMd: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
});
