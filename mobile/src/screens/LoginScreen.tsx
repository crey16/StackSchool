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
import { login } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { PrimaryButton } from "../components/PrimaryButton";
import { colors, spacing, radius } from "../theme";
import type { AuthStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setTokens = useAuthStore((s) => s.setTokens);
  const passwordRef = useRef<TextInput>(null);

  // Fade-in on mount
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, speed: 30, bounciness: 0 }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await login(email.trim().toLowerCase(), password);
      await setTokens(res.access_token, res.refresh_token);
    } catch (e: any) {
      const msg = e.message || "";
      if (msg.includes("401") || msg.includes("400")) {
        setError("Incorrect email or password.");
      } else {
        setError("Could not connect. Check your connection.");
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
            <Text style={styles.title}>StackSchool</Text>
            <Text style={styles.subtitle}>Log in to continue</Text>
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
                placeholder="Password"
                placeholderTextColor={colors.textDim}
                secureTextEntry={!showPassword}
                textContentType="password"
                returnKeyType="done"
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={handleLogin}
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

            <TouchableOpacity
              style={styles.forgotRow}
              onPress={() => navigation.navigate("ForgotPassword")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.error}>{error}</Text>
              </View>
            ) : null}

            <PrimaryButton
              label="Log In"
              onPress={handleLogin}
              loading={loading}
              style={styles.loginBtn}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate("Register")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.registerLink}
            >
              <Text style={styles.linkText}>Don't have an account? </Text>
              <Text style={styles.linkTextAccent}>Register</Text>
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
    marginBottom: spacing.xl + spacing.md,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.xs,
  },
  brandMark: {
    fontSize: 28,
    color: colors.green,
    fontWeight: "800",
    lineHeight: 40,
  },
  title: {
    fontSize: 38,
    fontWeight: "800",
    color: colors.green,
    letterSpacing: -1.2,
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
  forgotRow: {
    alignSelf: "flex-end",
    marginTop: 10,
    marginBottom: 4,
    minHeight: 36,
    justifyContent: "center",
  },
  forgotText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "600",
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
  loginBtn: { marginTop: spacing.lg, marginBottom: spacing.md },
  registerLink: {
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: spacing.xs,
  },
  linkText: {
    color: colors.textDim,
    fontSize: 14,
  },
  linkTextAccent: {
    color: colors.green,
    fontSize: 14,
    fontWeight: "600",
  },
});
