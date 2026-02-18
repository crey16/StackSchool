import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { resetPassword } from "../api/client";
import { PrimaryButton } from "../components/PrimaryButton";
import { PasswordChecklist } from "../components/PasswordChecklist";
import { colors, spacing, radius, typography } from "../theme";
import { isPasswordValid } from "../utils/passwordValidation";
import type { AuthStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "ResetPassword">;

export default function ResetPasswordScreen({ navigation }: Props) {
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const passwordValid = isPasswordValid(newPassword);
  const canSubmit = token.trim().length > 0 && passwordValid;

  const handleReset = async () => {
    if (!token.trim()) {
      setError("Please enter the reset token.");
      return;
    }
    if (!passwordValid) {
      setError("Password does not meet all requirements.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await resetPassword(token.trim(), newPassword);
      setSuccess(true);
    } catch (e: any) {
      const msg = e.message || "";
      if (msg.includes("400")) {
        setError("Invalid or expired reset token. Please request a new one.");
      } else if (msg.includes("422")) {
        try {
          const body = msg.split(": ").slice(1).join(": ");
          const parsed = JSON.parse(body);
          setError(parsed.detail || "Password does not meet requirements.");
        } catch {
          setError("Password does not meet requirements.");
        }
      } else {
        setError("Something went wrong. Check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successContainer}>
          <Text style={styles.successTitle}>Password Reset</Text>
          <Text style={styles.successBody}>
            Your password has been updated. Please log in with your new password.
          </Text>
          <PrimaryButton
            label="Go to Login"
            onPress={() => navigation.navigate("Login")}
            style={styles.loginBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>Set New Password</Text>
          <Text style={styles.subtitle}>
            Enter the reset token from your email and choose a new password.
          </Text>

          <Text style={styles.fieldLabel}>Reset Token</Text>
          <TextInput
            style={styles.input}
            placeholder="Paste your reset token here"
            placeholderTextColor={colors.textDim}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            value={token}
            onChangeText={setToken}
          />

          <Text style={styles.fieldLabel}>New Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Min 8 characters"
              placeholderTextColor={colors.textDim}
              secureTextEntry={!showPassword}
              textContentType="newPassword"
              returnKeyType="done"
              value={newPassword}
              onChangeText={setNewPassword}
              onFocus={() => setShowChecklist(true)}
              onSubmitEditing={handleReset}
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword((v) => !v)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={colors.textDim}
              />
            </TouchableOpacity>
          </View>

          {(showChecklist || newPassword.length > 0) && (
            <PasswordChecklist password={newPassword} />
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton
            label="Reset Password"
            onPress={handleReset}
            loading={loading}
            disabled={!canSubmit}
            style={styles.submitBtn}
          />

          <TouchableOpacity
            style={styles.requestNewRow}
            onPress={() => navigation.navigate("ForgotPassword")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.requestNewText}>Request a new token</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  kav: { flex: 1 },
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  header: { marginBottom: spacing.xl },
  backText: {
    color: colors.green,
    fontSize: 15,
    fontWeight: "600",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textMuted,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 16,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 52,
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
    minHeight: 52,
  },
  passwordInput: {
    flex: 1,
    color: colors.text,
    padding: spacing.md,
    fontSize: 16,
  },
  eyeBtn: {
    paddingHorizontal: spacing.md,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  error: {
    color: colors.red,
    fontSize: 14,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    lineHeight: 20,
  },
  submitBtn: { marginTop: spacing.md },
  requestNewRow: {
    marginTop: spacing.md,
    alignItems: "center",
  },
  requestNewText: {
    color: colors.textMuted,
    fontSize: 13,
    textDecorationLine: "underline",
  },
  successContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.green,
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  successBody: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  loginBtn: { width: "100%", maxWidth: 320 },
});
