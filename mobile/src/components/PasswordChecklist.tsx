import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "../theme";
import { PASSWORD_RULES } from "../utils/passwordValidation";

interface Props {
  password: string;
}

export function PasswordChecklist({ password }: Props) {
  return (
    <View style={styles.container}>
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <View key={rule.label} style={styles.row}>
            <Text style={[styles.icon, met && styles.iconMet]}>
              {met ? "+" : "-"}
            </Text>
            <Text style={[styles.label, met && styles.labelMet]}>
              {rule.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
    gap: spacing.sm,
  },
  icon: {
    width: 16,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "700",
    color: colors.textDim,
  },
  iconMet: {
    color: colors.green,
  },
  label: {
    fontSize: 13,
    color: colors.textDim,
    lineHeight: 18,
  },
  labelMet: {
    color: colors.green,
  },
});
