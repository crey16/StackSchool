import React, { useRef } from "react";
import {
  Animated,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { colors, radius, spacing, shadows } from "../theme";

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  noPadding?: boolean;
  pressable?: boolean;
  onPress?: () => void;
  activeOpacity?: number;
  accent?: "green" | "gold" | "none";
}

export function Card({
  children,
  style,
  elevated = false,
  noPadding = false,
  pressable = false,
  onPress,
  activeOpacity = 0.8,
  accent = "none",
}: CardProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.985,
      useNativeDriver: true,
      speed: 50,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 40,
      bounciness: 3,
    }).start();
  };

  const accentBorderColor =
    accent === "green"
      ? colors.green
      : accent === "gold"
      ? colors.gold
      : undefined;

  const containerStyle = [
    styles.card,
    elevated && styles.elevated,
    noPadding && styles.noPadding,
    accent !== "none" && {
      borderColor: accentBorderColor,
      borderWidth: 1.5,
    },
    style,
  ];

  if (pressable || onPress) {
    return (
      <Animated.View style={{ transform: [{ scale }] }}>
        <TouchableOpacity
          style={containerStyle}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={activeOpacity}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  elevated: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.borderStrong,
    ...shadows.md,
  },
  noPadding: {
    padding: 0,
  },
});
