import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../theme";

interface FeedbackBannerProps {
  correct: boolean;
  correctAnswerLabel?: string;
}

export function FeedbackBanner({ correct, correctAnswerLabel }: FeedbackBannerProps) {
  const slideAnim = useRef(new Animated.Value(12)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        speed: 50,
        bounciness: 5,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.banner,
        correct ? styles.correctBanner : styles.wrongBanner,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.row}>
        <Text style={correct ? styles.icon : styles.iconWrong}>
          {correct ? "✓" : "✕"}
        </Text>
        <Text style={[styles.title, correct ? styles.correctTitle : styles.wrongTitle]}>
          {correct ? "Correct!" : "Not quite"}
        </Text>
      </View>
      {!correct && correctAnswerLabel && (
        <Text style={styles.hint}>Correct: {correctAnswerLabel}</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    borderLeftWidth: 4,
  },
  correctBanner: {
    backgroundColor: colors.greenMuted,
    borderLeftColor: colors.green,
    borderWidth: 1,
    borderColor: colors.greenSubtle,
  },
  wrongBanner: {
    backgroundColor: colors.redMuted,
    borderLeftColor: colors.red,
    borderWidth: 1,
    borderColor: "#3b1212",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  icon: {
    fontSize: 14,
    color: colors.green,
    fontWeight: "700",
  },
  iconWrong: {
    fontSize: 14,
    color: colors.red,
    fontWeight: "700",
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
  },
  correctTitle: { color: colors.greenText },
  wrongTitle: { color: colors.redText },
  hint: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 5,
    lineHeight: 18,
  },
});
