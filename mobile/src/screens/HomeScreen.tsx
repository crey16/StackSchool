import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getModules, getNextRecommendation, logout } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { SecondaryButton } from "../components/SecondaryButton";
import { StatPill } from "../components/StatPill";
import { colors, spacing, radius, shadows } from "../theme";
import type { Module, NextRecommendation } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "Home">;

export default function HomeScreen({ navigation }: Props) {
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recommendation, setRecommendation] = useState<NextRecommendation | null>(null);
  const [recLoading, setRecLoading] = useState(false);

  const clearTokens = useAuthStore((s) => s.clearTokens);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const user = useAuthStore((s) => s.user);

  // Screen entry animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerSlide = useRef(new Animated.Value(-12)).current;
  const contentSlide = useRef(new Animated.Value(16)).current;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    setRecLoading(true);
    try {
      const [mods, rec] = await Promise.allSettled([
        getModules(),
        getNextRecommendation(),
      ]);
      if (mods.status === "fulfilled") {
        setModules(mods.value);
      } else {
        setError("Could not load modules. Check your connection.");
      }
      if (rec.status === "fulfilled") {
        setRecommendation(rec.value);
      }
    } finally {
      setLoading(false);
      setRecLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(headerSlide, { toValue: 0, useNativeDriver: true, speed: 28, bounciness: 0 }),
      Animated.timing(contentSlide, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start();
  }, [fetchData]);

  const handleLogout = async () => {
    if (refreshToken) {
      await logout(refreshToken);
    }
    await clearTokens();
  };

  const handleContinue = () => {
    if (!recommendation) {
      navigation.navigate("ScenarioPlayer", {});
      return;
    }
    if (recommendation.type === "lesson" && recommendation.lesson) {
      navigation.navigate("LessonPlayer", {
        lessonId: recommendation.lesson.id,
        lessonTitle: recommendation.lesson.title,
        contentJson: recommendation.lesson.content_json,
      });
    } else {
      navigation.navigate("ScenarioPlayer", {
        skillTag: recommendation.skill_tag,
        difficulty: recommendation.difficulty,
        moduleId: recommendation.scenario_filters?.module_id,
      });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.green} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (error && modules.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <Text style={styles.errorTitle}>Could not load content</Text>
          <Text style={styles.errorBody}>{error}</Text>
          <PrimaryButton label="Try Again" onPress={fetchData} style={styles.retryBtn} />
        </View>
      </SafeAreaView>
    );
  }

  const streakValue = user?.streak_count ?? 0;
  const xpValue = user?.xp ?? 0;
  const levelValue = user ? `${user.level}` : "—";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <Animated.View
          style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: headerSlide }] }]}
        >
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>StackSchool</Text>
            {user && (
              <Text style={styles.headerGreet}>
                Good session, {user.email.split("@")[0]}
              </Text>
            )}
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.friendsBtn}
              onPress={() => navigation.navigate("Friends")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.friendsBtnText}>Friends</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleLogout}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.logoutText}>Log out</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* ── Stats row ── */}
        <Animated.View
          style={[styles.statsRow, { opacity: fadeAnim, transform: [{ translateY: contentSlide }] }]}
        >
          <StatPill
            value={streakValue}
            label="Streak"
            accent={streakValue > 0}
            iconName="flame"
            onPress={() => navigation.navigate("ActivityCalendar")}
          />
          <StatPill
            value={xpValue.toLocaleString()}
            label="XP"
            gold
            iconName="star"
          />
          <StatPill
            value={levelValue}
            label="Level"
            iconName="trending-up"
          />
        </Animated.View>

        {/* ── Daily Lesson card ── */}
        <Animated.View style={[{ opacity: fadeAnim, transform: [{ translateY: contentSlide }] }]}>
          <TouchableOpacity
            style={styles.dailyCard}
            activeOpacity={0.82}
            onPress={() => navigation.navigate("DailyLesson")}
          >
            {/* Gold accent top stripe */}
            <View style={styles.dailyAccentBar} />
            <View style={styles.dailyCardInner}>
              <View style={styles.dailyCardLeft}>
                <View style={styles.dailyBadge}>
                  <Text style={styles.dailyBadgeText}>DAILY</Text>
                </View>
                <Text style={styles.dailyTitle}>Daily Lesson</Text>
                <Text style={styles.dailySub}>New challenge every day</Text>
              </View>
              <View style={styles.dailyChevronWrap}>
                <Text style={styles.dailyChevron}>›</Text>
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Continue Learning card ── */}
        <Animated.View style={[{ opacity: fadeAnim, transform: [{ translateY: contentSlide }] }]}>
          <Card elevated style={styles.continueCard}>
            <View style={styles.continueHeader}>
              <Text style={styles.continueHeading}>Continue Learning</Text>
              {!recLoading && recommendation && (
                <View style={styles.recTypePill}>
                  <Text style={styles.recTypeText}>
                    {recommendation.type === "lesson" ? "Lesson" : "Hands"}
                  </Text>
                </View>
              )}
            </View>
            {recLoading ? (
              <ActivityIndicator color={colors.green} style={{ marginVertical: 8 }} />
            ) : recommendation ? (
              <Text style={styles.continueReason} numberOfLines={2}>
                {recommendation.reason}
              </Text>
            ) : (
              <Text style={styles.continueReason}>Pick up where you left off.</Text>
            )}
            <PrimaryButton
              label="Continue"
              onPress={handleContinue}
              disabled={recLoading}
              style={styles.continueBtn}
            />
            <SecondaryButton
              label="Practice Hands"
              onPress={() => navigation.navigate("ScenarioPlayer", {})}
            />
          </Card>
        </Animated.View>

        {/* ── Modules section ── */}
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Modules</Text>
            <View style={styles.sectionDivider} />
          </View>

          {modules.map((item, idx) => (
            <ModuleCard
              key={item.id}
              item={item}
              index={idx}
              onPress={() =>
                navigation.navigate("ModuleDetail", {
                  moduleId: item.id,
                  moduleTitle: item.title,
                })
              }
            />
          ))}
        </Animated.View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

// Animated module card
function ModuleCard({
  item,
  index,
  onPress,
}: {
  item: Module;
  index: number;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const entryAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entryAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 60,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.975, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  };

  return (
    <Animated.View
      style={[
        { opacity: entryAnim, transform: [{ scale }, { translateY: entryAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
        { marginHorizontal: H_PAD_VAL, marginBottom: 10 },
      ]}
    >
      <TouchableOpacity
        style={styles.moduleCard}
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        <View style={styles.moduleNumBadge}>
          <Text style={styles.moduleNum}>{index + 1}</Text>
        </View>
        <View style={styles.moduleCardLeft}>
          <Text style={styles.moduleTitle}>{item.title}</Text>
          <Text style={styles.moduleDesc} numberOfLines={2}>
            {item.description}
          </Text>
        </View>
        <Text style={styles.moduleChevron}>›</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const H_PAD_VAL = 20;

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 48 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bg,
    padding: spacing.xl,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: spacing.md,
  },
  errorTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  errorBody: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: "center",
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  retryBtn: { width: 160 },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: H_PAD_VAL,
    paddingTop: spacing.md,
    paddingBottom: 12,
  },
  headerLeft: { flex: 1 },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  brandMark: {
    fontSize: 22,
    color: colors.green,
    fontWeight: "800",
    lineHeight: 32,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.green,
    letterSpacing: -0.7,
  },
  headerGreet: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 4,
  },
  friendsBtn: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    backgroundColor: colors.greenSubtle,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.greenMuted,
  },
  friendsBtnText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  logoutText: { color: colors.textDim, fontSize: 13 },

  // Stats
  statsRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: H_PAD_VAL,
    marginBottom: 16,
  },

  // Daily card
  dailyCard: {
    marginHorizontal: H_PAD_VAL,
    marginBottom: 12,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.goldSubtle,
    overflow: "hidden",
    ...shadows.md,
  },
  dailyAccentBar: {
    height: 3,
    backgroundColor: colors.gold,
    opacity: 0.85,
  },
  dailyCardInner: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    paddingTop: 12,
    gap: 12,
  },
  dailyCardLeft: { flex: 1 },
  dailyBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.goldMuted,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.goldSubtle,
  },
  dailyBadgeText: {
    color: colors.goldText,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  dailyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 3,
  },
  dailySub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  dailyChevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.goldMuted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.goldSubtle,
  },
  dailyChevron: {
    fontSize: 18,
    color: colors.goldText,
    lineHeight: 22,
  },

  // Continue card
  continueCard: {
    marginHorizontal: H_PAD_VAL,
    marginBottom: 12,
  },
  continueHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  continueHeading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  recTypePill: {
    backgroundColor: colors.greenMuted,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.greenSubtle,
  },
  recTypeText: {
    color: colors.greenText,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  continueReason: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  continueBtn: { marginBottom: 10 },

  // Section header
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: H_PAD_VAL,
    paddingTop: 20,
    paddingBottom: 12,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.textDim,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  sectionDivider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },

  // Module cards (individual styles; rendered by ModuleCard component)
  moduleCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 68,
    ...shadows.sm,
  },
  moduleNumBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  moduleNum: {
    color: colors.textDim,
    fontSize: 13,
    fontWeight: "700",
  },
  moduleCardLeft: { flex: 1 },
  moduleTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 3,
  },
  moduleDesc: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  moduleChevron: {
    fontSize: 20,
    color: colors.textDim,
    marginLeft: 4,
  },
  bottomSpacer: { height: spacing.xl },
});
