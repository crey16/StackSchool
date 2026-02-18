import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Markdown from "react-native-markdown-display";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { completeLessonOnServer, getMe, recordAttempt } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { useProgressStore } from "../stores/progressStore";
import { ProgressBar } from "../components/ProgressBar";
import { PrimaryButton } from "../components/PrimaryButton";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { Card } from "../components/Card";
import { colors, spacing, radius, shadows } from "../theme";
import type { Screen as LessonScreen } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "LessonPlayer">;

const mdStyles = {
  body: { color: colors.textSecondary, fontSize: 17, lineHeight: 28 },
  heading1: { color: colors.text, fontSize: 22, fontWeight: "700" as const, marginBottom: 10 },
  heading2: { color: colors.text, fontSize: 19, fontWeight: "600" as const, marginBottom: 8 },
  strong: { color: colors.green, fontWeight: "700" as const },
  em: { color: colors.textMuted },
  bullet_list: { marginVertical: 6 },
  ordered_list: { marginVertical: 6 },
  list_item: { marginVertical: 4, color: colors.textSecondary },
  paragraph: { marginVertical: 8 },
  code_inline: {
    backgroundColor: colors.surfaceHigh,
    color: colors.greenText,
    borderRadius: 4,
    paddingHorizontal: 5,
    fontSize: 15,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
};

function RecapScreen({ content, onNext }: { content: string; onNext: () => void }) {
  const slideAnim = useRef(new Animated.Value(16)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, speed: 28, bounciness: 3 }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[recapStyles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
    >
      <View style={recapStyles.header}>
        <View style={recapStyles.headerBadge}>
          <Text style={recapStyles.headerBadgeText}>KEY TAKEAWAY</Text>
        </View>
        <Text style={recapStyles.headerLabel}>You've got this</Text>
      </View>
      <Markdown style={mdStyles}>{content}</Markdown>
      <PrimaryButton label="Finish Lesson" onPress={onNext} style={{ marginTop: spacing.lg }} />
    </Animated.View>
  );
}

const recapStyles = StyleSheet.create({
  container: { width: "100%", maxWidth: 540 },
  header: {
    backgroundColor: colors.greenMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.green,
    borderWidth: 1,
    borderColor: colors.greenSubtle,
  },
  headerBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.greenSubtle,
    borderRadius: radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  headerBadgeText: {
    color: colors.green,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  headerLabel: {
    color: colors.greenText,
    fontSize: 15,
    fontWeight: "700",
  },
});

export default function LessonPlayerScreen({ route, navigation }: Props) {
  const { lessonId, lessonTitle, contentJson } = route.params;
  const screens = contentJson.screens;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [finished, setFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [streakCount, setStreakCount] = useState<number | null>(null);

  // XP animation
  const xpAnim = useRef(new Animated.Value(0)).current;
  // Content fade between screens
  const contentFade = useRef(new Animated.Value(1)).current;
  // Finish screen entry
  const finishAnim = useRef(new Animated.Value(0)).current;
  const finishSlide = useRef(new Animated.Value(30)).current;

  const markComplete = useProgressStore((s) => s.markComplete);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    navigation.setOptions({ title: lessonTitle, headerShown: false });
  }, [navigation, lessonTitle]);

  const screen: LessonScreen | undefined = screens[currentIndex];
  const progress = screens.length > 0 ? (currentIndex + 1) / screens.length : 0;
  const isCorrect = selectedId !== null && selectedId === screen?.correct_choice_id;

  const animateXp = () => {
    xpAnim.setValue(0);
    Animated.sequence([
      Animated.spring(xpAnim, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 8 }),
      Animated.delay(1600),
      Animated.timing(xpAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start();
  };

  const fadeOutIn = (cb: () => void) => {
    Animated.timing(contentFade, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      cb();
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleFinish = async () => {
    markComplete(lessonId);
    try {
      const res = await completeLessonOnServer(lessonId);
      setEarnedXp(res.xp_earned);
      setStreakCount(res.streak_count);
      const user = await getMe();
      setUser(user);
    } catch {}
    setFinished(true);
    Animated.parallel([
      Animated.timing(finishAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(finishSlide, { toValue: 0, useNativeDriver: true, speed: 28, bounciness: 5 }),
    ]).start(() => {
      animateXp();
    });
  };

  const handleNext = () => {
    if (currentIndex + 1 >= screens.length) {
      handleFinish();
    } else {
      fadeOutIn(() => {
        setSelectedId(null);
        setShowFeedback(false);
        setCurrentIndex((i) => i + 1);
      });
    }
  };

  const handleSelect = async (choiceId: string) => {
    if (showFeedback && screen?.type === "question") return;
    setSelectedId(choiceId);
    setShowFeedback(true);
    const correct = choiceId === screen?.correct_choice_id;
    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    }
    try {
      await recordAttempt(lessonId, correct, choiceId);
    } catch {}
  };

  const handleDrillSelect = async (choiceId: string) => {
    setSelectedId(choiceId);
    setShowFeedback(true);
    const correct = choiceId === screen?.correct_choice_id;
    if (correct) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    try {
      await recordAttempt(lessonId, correct, choiceId);
    } catch {}
  };

  // Finished screen
  if (finished) {
    return (
      <SafeAreaView style={styles.safe}>
        <Animated.View
          style={[
            styles.finishContainer,
            { opacity: finishAnim, transform: [{ translateY: finishSlide }] },
          ]}
        >
          {/* Completion icon */}
          <View style={styles.completionCircle}>
            <Text style={styles.completionIcon}>✓</Text>
          </View>

          <Text style={styles.finishTitle}>Lesson Complete!</Text>
          <Text style={styles.finishSub}>{lessonTitle}</Text>

          {/* XP badge with animation */}
          <Animated.View
            style={[
              styles.xpBadge,
              {
                opacity: xpAnim,
                transform: [
                  {
                    scale: xpAnim.interpolate({
                      inputRange: [0, 0.6, 1],
                      outputRange: [0.6, 1.1, 1],
                    }),
                  },
                  {
                    translateY: xpAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [12, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.xpBadgeLabel}>XP EARNED</Text>
            <Text style={styles.xpBadgeText}>+{earnedXp}</Text>
          </Animated.View>

          {streakCount !== null && streakCount > 0 && (
            <View style={styles.streakBadge}>
              <Text style={styles.streakText}>{streakCount} day streak</Text>
            </View>
          )}

          <PrimaryButton
            label="Back to Lessons"
            onPress={() => navigation.goBack()}
            style={styles.finishBtn}
          />
        </Animated.View>
      </SafeAreaView>
    );
  }

  if (!screen) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>No content available for this lesson.</Text>
          <PrimaryButton
            label="Go Back"
            onPress={() => navigation.goBack()}
            style={{ marginTop: spacing.lg, width: 180 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const correctChoice = screen.choices?.find((c) => c.id === screen.correct_choice_id);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.closeBtn}
        >
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
        <View style={styles.progressWrapper}>
          <ProgressBar progress={progress} height={6} glow />
        </View>
        <Text style={styles.progressLabel}>
          {currentIndex + 1}/{screens.length}
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.inner, { opacity: contentFade }]}>

          {/* Info screen */}
          {screen.type === "info" && (
            <>
              <Card elevated style={styles.contentCard}>
                <Markdown style={mdStyles}>{screen.content}</Markdown>
              </Card>
              <PrimaryButton label="Next" onPress={handleNext} style={styles.actionBtn} />
            </>
          )}

          {/* Recap screen */}
          {screen.type === "recap" && (
            <RecapScreen content={screen.content} onNext={handleNext} />
          )}

          {/* Question screen */}
          {screen.type === "question" && (
            <>
              <Card elevated style={styles.contentCard}>
                <Markdown style={mdStyles}>{screen.content}</Markdown>
              </Card>

              <View style={styles.choicesGroup}>
                {screen.choices?.map((c) => {
                  let choiceStyle = styles.choice;
                  if (showFeedback && c.id === screen.correct_choice_id) {
                    choiceStyle = { ...styles.choice, ...styles.choiceCorrect };
                  } else if (showFeedback && c.id === selectedId && !isCorrect) {
                    choiceStyle = { ...styles.choice, ...styles.choiceWrong };
                  } else if (!showFeedback && c.id === selectedId) {
                    choiceStyle = { ...styles.choice, ...styles.choiceSelected };
                  }
                  return (
                    <ChoiceButton
                      key={c.id}
                      label={c.label}
                      choiceStyle={choiceStyle}
                      onPress={() => handleSelect(c.id)}
                      disabled={showFeedback}
                    />
                  );
                })}
              </View>

              {showFeedback && (
                <>
                  <FeedbackBanner
                    correct={isCorrect}
                    correctAnswerLabel={!isCorrect ? correctChoice?.label : undefined}
                  />
                  <PrimaryButton
                    label={currentIndex + 1 >= screens.length ? "Finish" : "Next"}
                    onPress={handleNext}
                    style={styles.actionBtn}
                  />
                </>
              )}
            </>
          )}

          {/* Drill screen */}
          {screen.type === "drill" && (
            <>
              <Card elevated style={styles.contentCard}>
                <View style={styles.drillTag}>
                  <Text style={styles.drillTagText}>Drill</Text>
                </View>
                <Markdown style={mdStyles}>{screen.content}</Markdown>
              </Card>

              <View style={styles.choicesGroup}>
                {screen.choices?.map((c) => {
                  let choiceStyle = styles.choice;
                  if (showFeedback && c.id === screen.correct_choice_id) {
                    choiceStyle = { ...styles.choice, ...styles.choiceCorrect };
                  } else if (
                    showFeedback &&
                    c.id === selectedId &&
                    selectedId !== screen.correct_choice_id
                  ) {
                    choiceStyle = { ...styles.choice, ...styles.choiceWrong };
                  }
                  return (
                    <ChoiceButton
                      key={c.id}
                      label={c.label}
                      choiceStyle={choiceStyle}
                      onPress={() => handleDrillSelect(c.id)}
                      disabled={showFeedback && isCorrect}
                    />
                  );
                })}
              </View>

              {showFeedback && !isCorrect && (
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => {
                    setSelectedId(null);
                    setShowFeedback(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.retryText}>Try Again</Text>
                </TouchableOpacity>
              )}

              {showFeedback && isCorrect && (
                <>
                  <FeedbackBanner correct />
                  <PrimaryButton
                    label={currentIndex + 1 >= screens.length ? "Finish" : "Next"}
                    onPress={handleNext}
                    style={styles.actionBtn}
                  />
                </>
              )}
            </>
          )}

          <View style={styles.bottomSpacer} />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Animated choice button
function ChoiceButton({
  label,
  choiceStyle,
  onPress,
  disabled,
}: {
  label: string;
  choiceStyle: object;
  onPress: () => void;
  disabled: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => {
    if (disabled) return;
    Animated.spring(scale, { toValue: 0.975, useNativeDriver: true, speed: 60, bounciness: 0 }).start();
  };
  const pressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 3 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={choiceStyle}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled}
        activeOpacity={0.85}
      >
        <Text style={styles.choiceText}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  errorText: { color: colors.textMuted, fontSize: 16, textAlign: "center" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceElevated,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  closeBtnText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
  progressWrapper: { flex: 1 },
  progressLabel: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: "700",
    minWidth: 36,
    textAlign: "right",
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    alignItems: "center",
  },
  inner: { width: "100%", maxWidth: 560 },
  contentCard: { marginBottom: 14 },
  drillTag: {
    backgroundColor: colors.purpleMuted,
    borderRadius: radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: "flex-start",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.purpleMuted,
  },
  drillTagText: {
    color: colors.purpleText,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  choicesGroup: { gap: 10, marginTop: 4 },
  choice: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 15,
    borderWidth: 2,
    borderColor: colors.border,
    minHeight: 54,
    justifyContent: "center",
    ...shadows.sm,
  },
  choiceSelected: {
    borderColor: colors.blue,
    backgroundColor: colors.blueMuted,
  },
  choiceCorrect: {
    borderColor: colors.green,
    backgroundColor: colors.greenMuted,
  },
  choiceWrong: {
    borderColor: colors.red,
    backgroundColor: colors.redMuted,
  },
  choiceText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500",
  },
  actionBtn: { marginTop: 12 },
  retryBtn: {
    backgroundColor: colors.amberMuted,
    borderRadius: radius.md,
    padding: 15,
    alignItems: "center",
    marginTop: 12,
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#5a3000",
  },
  retryText: { color: colors.amberText, fontSize: 16, fontWeight: "700" },

  // Finish screen
  finishContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  completionCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.greenMuted,
    borderWidth: 2,
    borderColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
    ...shadows.glow,
  },
  completionIcon: {
    fontSize: 34,
    color: colors.green,
    fontWeight: "800",
  },
  finishTitle: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: spacing.xs,
    letterSpacing: -0.6,
    textAlign: "center",
  },
  finishSub: {
    color: colors.textMuted,
    fontSize: 15,
    marginBottom: spacing.xl,
    textAlign: "center",
    lineHeight: 22,
  },
  xpBadge: {
    backgroundColor: colors.goldMuted,
    borderRadius: radius.xl,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.goldSubtle,
    alignItems: "center",
    ...shadows.gold,
  },
  xpBadgeLabel: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  xpBadgeText: {
    color: colors.goldText,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.amberMuted,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    paddingVertical: 7,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: "#5a3000",
  },
  streakIcon: { fontSize: 14 },
  streakText: {
    color: colors.amberText,
    fontSize: 14,
    fontWeight: "600",
  },
  finishBtn: { width: "100%", maxWidth: 320 },
  bottomSpacer: { height: 60 },
});
