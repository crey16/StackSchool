import React, { useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing, shadows } from "../theme";

interface StatPillProps {
  value: string | number;
  label: string;
  accent?: boolean;
  gold?: boolean;
  onPress?: () => void;
  iconName?: React.ComponentProps<typeof Ionicons>["name"];
}

export function StatPill({ value, label, accent = false, gold = false, onPress, iconName }: StatPillProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  };

  // Icon color matches the label beneath it for each variant
  const iconColor = accent
    ? colors.greenText   // same as accentLabel
    : gold
    ? colors.goldText    // same as goldLabel
    : colors.textSecondary; // same as default label

  const inner = (
    <View
      style={[
        styles.pill,
        accent && styles.accentPill,
        gold && styles.goldPill,
      ]}
    >
      {iconName && (
        <Ionicons
          name={iconName}
          size={16}
          color={iconColor}
          style={styles.icon}
        />
      )}
      <Text style={[styles.value, accent && styles.accentValue, gold && styles.goldValue]}>
        {value}
      </Text>
      <Text style={[styles.label, accent && styles.accentLabel, gold && styles.goldLabel]}>
        {label}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Animated.View style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}
        >
          {inner}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return inner;
}

const styles = StyleSheet.create({
  pill: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 3,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 76,
    ...shadows.sm,
  },
  accentPill: {
    backgroundColor: colors.greenMuted,
    borderColor: colors.greenSubtle,
  },
  goldPill: {
    backgroundColor: colors.goldMuted,
    borderColor: colors.goldSubtle,
  },
  icon: {
    marginBottom: 3,
  },
  value: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  accentValue: { color: colors.green },
  goldValue: { color: colors.goldText },
  label: {
    fontSize: 10,
    color: colors.textDim,
    fontWeight: "700",
    marginTop: 1,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  accentLabel: { color: colors.greenText },
  goldLabel: { color: colors.gold },
});
