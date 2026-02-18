import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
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
import { register } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { PrimaryButton } from "../components/PrimaryButton";
import { PasswordChecklist } from "../components/PasswordChecklist";
import { colors, spacing, radius } from "../theme";
import { isPasswordValid } from "../utils/passwordValidation";
import type { AuthStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "Register">;

export default function RegisterScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setTokens = useAuthStore((s) => s.setTokens);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const passwordValid = isPasswordValid(password);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;
  const canSubmit = email.trim().length > 0 && passwordValid && passwordsMatch;

  // Fade-in on mount
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 380, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, speed: 30, bounciness: 0 }),
    ]).start();
  }, []);

  const handleRegister = async () => {
    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }
    if (!passwordValid) {
      setError("Password does not meet all requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await register(email.trim().toLowerCase(), password);
      await setTokens(res.access_token, res.refresh_token);
    } catch (e: any) {
      const msg = e.message || "";
      if (msg.includes("409")) {
        setError("An account with this email already exists.");
      } else if (msg.includes("422")) {
        try {
          const body = msg.split(": ").slice(1).join(": ");
          const parsed = JSON.parse(body);
          setError(parsed.detail || "Password does not meet requirements.");
        } catch {
          setError("Password does not meet requirements.");
        }
      } else {
        setError("Could not create account. Check your connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.logoSection,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>Start your poker journey</Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.form,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
            ]}
          >
            <Text style={styles.fieldLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.textDim}
              autoCapitalize="none"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              value={email}
              onChangeText={setEmail}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                ref={passwordRef}
                style={styles.passwordInput}
                placeholder="Min 8 characters"
                placeholderTextColor={colors.textDim}
                secureTextEntry={!showPassword}
                textContentType="newPassword"
                returnKeyType="next"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setShowChecklist(true)}
                onSubmitEditing={() => confirmRef.current?.focus()}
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

            {(showChecklist || password.length > 0) && (
              <View style={styles.checklistWrapper}>
                <PasswordChecklist password={password} />
              </View>
            )}

            <Text style={styles.fieldLabel}>Confirm Password</Text>
            <View style={styles.passwordRow}>
              <TextInput
                ref={confirmRef}
                style={styles.passwordInput}
                placeholder="Repeat password"
                placeholderTextColor={colors.textDim}
                secureTextEntry={!showConfirm}
                textContentType="newPassword"
                returnKeyType="done"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onSubmitEditing={handleRegister}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowConfirm((v) => !v)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name={showConfirm ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.textDim}
                />
              </TouchableOpacity>
            </View>

            {confirmPassword.length > 0 && !passwordsMatch && (
              <Text style={styles.mismatch}>Passwords do not match.</Text>
            )}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.error}>{error}</Text>
              </View>
            ) : null}

            <PrimaryButton
              label="Create Account"
              onPress={handleRegister}
              loading={loading}
              disabled={!canSubmit}
              style={styles.registerBtn}
            />

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.loginLink}
            >
              <Text style={styles.linkText}>Already have an account? </Text>
              <Text style={styles.linkTextAccent}>Log in</Text>
            </TouchableOpacity>
          </Animated.View>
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
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: spacing.xl,
  },
  logoSection: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.xs,
  },
  brandMark: {
    fontSize: 24,
    color: colors.green,
    fontWeight: "800",
    lineHeight: 38,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textMuted,
    letterSpacing: 0.1,
  },
  form: { width: "100%" },
  fieldLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textDim,
    marginBottom: 6,
    marginTop: spacing.md,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 52,
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 52,
  },
  passwordInput: {
    flex: 1,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 16,
  },
  eyeBtn: {
    width: 46,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  checklistWrapper: {
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  mismatch: {
    color: colors.redText,
    fontSize: 12,
    marginTop: 4,
    marginBottom: spacing.xs,
  },
  errorBox: {
    backgroundColor: colors.redMuted,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "#3b1212",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.sm,
  },
  error: {
    color: colors.redText,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  registerBtn: { marginTop: spacing.lg, marginBottom: spacing.md },
  loginLink: {
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: spacing.xs,
  },
  linkText: { color: colors.textDim, fontSize: 14 },
  linkTextAccent: { color: colors.green, fontSize: 14, fontWeight: "600" },
});
