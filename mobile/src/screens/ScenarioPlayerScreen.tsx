import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  getMe,
  getRandomScenario,
  SessionExpiredError,
  submitScenario,
} from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { SecondaryButton } from "../components/SecondaryButton";
import { colors, spacing, radius, shadows } from "../theme";
import type { Scenario, ScenarioSubmitResponse } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "ScenarioPlayer">;

// ── Playing card component ──────────────────────────────────────────────────
function PlayingCard({
  card,
  size = "hero",
}: {
  card: string;
  size?: "hero" | "board";
}) {
  const isHero = size === "hero";
  // Detect suit for color
  const hasSuit = (suit: string) => card.includes(suit);
  const isRed = hasSuit("♥") || hasSuit("♦") || hasSuit("h") || hasSuit("d");

  return (
    <View style={[cardStyles.card, isHero ? cardStyles.heroCard : cardStyles.boardCard]}>
      <Text
        style={[
          cardStyles.text,
          isHero ? cardStyles.heroText : cardStyles.boardText,
          isRed && cardStyles.redText,
        ]}
      >
        {card}
      </Text>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    borderWidth: 2,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderColor: colors.green,
    paddingHorizontal: 16,
    paddingVertical: 13,
    minWidth: 60,
    ...shadows.glow,
  },
  boardCard: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    paddingHorizontal: 13,
    paddingVertical: 10,
    minWidth: 50,
    ...shadows.sm,
  },
  text: { fontWeight: "800" },
  heroText: { fontSize: 20, color: colors.text },
  boardText: { fontSize: 16, color: colors.text },
  redText: { color: "#ff5555" },
});

// ── Villain archetype chip ──────────────────────────────────────────────────
function VillainChip({ archetype }: { archetype: string }) {
  return (
    <View style={villainStyles.chip}>
      <Text style={villainStyles.label}>VILLAIN</Text>
      <Text style={villainStyles.text}>{archetype}</Text>
    </View>
  );
}

const villainStyles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignSelf: "flex-start",
  },
  label: {
    fontSize: 9,
    color: colors.textDim,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  text: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: "600",
  },
});

// ── Animated choice button ──────────────────────────────────────────────────
function ScenarioChoice({
  label,
  style,
  onPress,
  disabled,
}: {
  label: string;
  style: object;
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
        style={style}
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

// ── Main screen ─────────────────────────────────────────────────────────────
export default function ScenarioPlayerScreen({ route, navigation }: Props) {
  const params = route.params;
  const setUser = useAuthStore((s) => s.setUser);

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [result, setResult] = useState<ScenarioSubmitResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // XP animation
  const xpFadeAnim = useRef(new Animated.Value(0)).current;
  // Result panel slide-in
  const resultAnim = useRef(new Animated.Value(0)).current;
  const resultSlide = useRef(new Animated.Value(20)).current;

  const animateXp = useCallback(() => {
    xpFadeAnim.setValue(0);
    Animated.sequence([
      Animated.spring(xpFadeAnim, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 8 }),
      Animated.delay(1400),
      Animated.timing(xpFadeAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [xpFadeAnim]);

  const animateResult = useCallback(() => {
    resultAnim.setValue(0);
    resultSlide.setValue(20);
    Animated.parallel([
      Animated.timing(resultAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(resultSlide, { toValue: 0, useNativeDriver: true, speed: 30, bounciness: 5 }),
    ]).start();
  }, [resultAnim, resultSlide]);

  const fetchScenario = useCallback(async () => {
    setLoading(true);
    setError("");
    setSelectedId(null);
    setResult(null);
    resultAnim.setValue(0);
    try {
      const data = await getRandomScenario({
        moduleId: params?.moduleId ?? undefined,
        difficulty: params?.difficulty ?? undefined,
        skillTag: params?.skillTag ?? undefined,
      });
      setScenario(data);
    } catch (e: any) {
      if (e instanceof SessionExpiredError) return;
      setError("Could not load a scenario. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [params?.moduleId, params?.difficulty, params?.skillTag]);

  useEffect(() => {
    fetchScenario();
  }, [fetchScenario]);

  const handleSelect = async (choiceId: string) => {
    if (selectedId || !scenario) return;
    setSelectedId(choiceId);
    setSubmitting(true);
    try {
      const res = await submitScenario(scenario.id, choiceId);
      setResult(res);
      if (res.is_correct) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
      animateResult();
      if (res.xp_awarded > 0) {
        setTimeout(animateXp, 300);
      }
      const user = await getMe();
      setUser(user);
    } catch (e: any) {
      if (e instanceof SessionExpiredError) return;
      setError("Could not submit your answer. Please try again.");
      setSelectedId(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.green} />
          <Text style={styles.loadingText}>Dealing your hand...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorBody}>{error}</Text>
          <PrimaryButton label="Try Again" onPress={fetchScenario} style={styles.retryBtn} />
          <SecondaryButton
            label="Go Back"
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!scenario) return null;

  const sj = scenario.scenario_json;
  const resultTitle = result
    ? result.is_correct
      ? "Correct"
      : result.xp_awarded > 0
      ? "Acceptable"
      : "Incorrect"
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Training banner ── */}
        {(params?.skillTag || scenario.skill_tag) && (
          <View style={styles.trainingBanner}>
            <View style={styles.trainingLeft}>
              <Text style={styles.trainingLabel}>Training Mode</Text>
              <Text style={styles.trainingSkill}>
                {(params?.skillTag ?? scenario.skill_tag).replace(/_/g, " ")}
              </Text>
            </View>
            <View style={styles.diffBadge}>
              <Text style={styles.diffLabel}>DIFF</Text>
              <Text style={styles.diffText}>
                {params?.difficulty ?? scenario.difficulty}
              </Text>
            </View>
          </View>
        )}

        {/* ── Prompt card ── */}
        <Card elevated style={styles.promptCard}>
          <Text style={styles.promptText}>{sj.prompt}</Text>
        </Card>

        {/* ── Hero hand ── */}
        {sj.hero_cards.length > 0 && (
          <View style={styles.cardsSection}>
            <Text style={styles.cardsLabel}>Your Hand</Text>
            <View style={styles.cardsRow}>
              {sj.hero_cards.map((card, i) => (
                <PlayingCard key={i} card={card} size="hero" />
              ))}
            </View>
          </View>
        )}

        {/* ── Board ── */}
        {sj.board && sj.board.length > 0 && (
          <View style={styles.cardsSection}>
            <Text style={styles.cardsLabel}>
              {sj.street ? sj.street : "Board"}
            </Text>
            <View style={styles.cardsRow}>
              {sj.board.map((card, i) => (
                <PlayingCard key={i} card={card} size="board" />
              ))}
            </View>
          </View>
        )}

        {/* ── Villain ── */}
        {sj.villain_archetype && (
          <View style={styles.villainRow}>
            <VillainChip archetype={sj.villain_archetype} />
          </View>
        )}

        {/* ── Divider before choices ── */}
        <View style={styles.choicesDivider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerLabel}>What's your play?</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* ── Choices ── */}
        <View style={styles.choicesSection}>
          {sj.choices.map((choice) => {
            let choiceStyle = styles.choiceBtn;
            if (selectedId && result) {
              if (choice.id === result.correct_choice_id) {
                choiceStyle = { ...styles.choiceBtn, ...styles.choiceCorrect };
              } else if (choice.id === selectedId && choice.id !== result.correct_choice_id) {
                choiceStyle = { ...styles.choiceBtn, ...styles.choiceWrong };
              }
            } else if (choice.id === selectedId) {
              choiceStyle = { ...styles.choiceBtn, ...styles.choiceSelected };
            }
            return (
              <ScenarioChoice
                key={choice.id}
                label={choice.label}
                style={choiceStyle}
                onPress={() => handleSelect(choice.id)}
                disabled={!!selectedId}
              />
            );
          })}
        </View>

        {submitting && (
          <ActivityIndicator
            size="small"
            color={colors.green}
            style={{ marginTop: spacing.lg }}
          />
        )}

        {/* ── Result section ── */}
        {result && resultTitle && (
          <Animated.View
            style={[
              styles.resultSection,
              { opacity: resultAnim, transform: [{ translateY: resultSlide }] },
            ]}
          >
            {/* Result header */}
            <View
              style={[
                styles.resultHeader,
                result.is_correct ? styles.resultHeaderCorrect : styles.resultHeaderWrong,
              ]}
            >
              <View style={styles.resultHeaderLeft}>
                <Text style={[
                  styles.resultStatusIcon,
                  result.is_correct ? styles.resultIconCorrect : styles.resultIconWrong,
                ]}>
                  {result.is_correct ? "✓" : "✕"}
                </Text>
                <Text
                  style={[
                    styles.resultTitle,
                    result.is_correct ? styles.resultTitleCorrect : styles.resultTitleWrong,
                  ]}
                >
                  {resultTitle}
                </Text>
              </View>

              {result.xp_awarded > 0 && (
                <Animated.View
                  style={[
                    styles.xpBadge,
                    {
                      opacity: xpFadeAnim,
                      transform: [
                        {
                          scale: xpFadeAnim.interpolate({
                            inputRange: [0, 0.5, 1],
                            outputRange: [0.7, 1.1, 1],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <Text style={styles.xpText}>+{result.xp_awarded} XP</Text>
                </Animated.View>
              )}
            </View>

            {/* Explanation */}
            <Card style={styles.explanationCard}>
              <Text style={styles.explanationLabel}>Explanation</Text>
              <Text style={styles.explanationText}>{result.explanation}</Text>
            </Card>

            {/* Rule of thumb */}
            <View style={styles.ruleCard}>
              <View style={styles.ruleHeader}>
                <Text style={styles.ruleLabel}>Rule of Thumb</Text>
              </View>
              <Text style={styles.ruleText}>{result.rule_of_thumb}</Text>
            </View>

            {/* Actions */}
            <PrimaryButton
              label="Next Hand"
              onPress={fetchScenario}
              style={styles.nextBtn}
            />
            <SecondaryButton
              label="Back to Home"
              onPress={() => navigation.goBack()}
            />
          </Animated.View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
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
  loadingText: {
    color: colors.textMuted,
    fontSize: 15,
    marginTop: spacing.md,
    fontStyle: "italic",
  },
  errorTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  errorBody: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: "center",
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  retryBtn: { width: "100%", maxWidth: 280, marginBottom: spacing.sm },
  backBtn: { width: "100%", maxWidth: 280 },

  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },

  // Training banner
  trainingBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.greenMuted,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
    borderWidth: 1,
    borderColor: colors.greenSubtle,
  },
  trainingLeft: { flex: 1 },
  trainingLabel: {
    fontSize: 9,
    color: colors.green,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  trainingSkill: {
    fontSize: 14,
    color: colors.greenText,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  diffBadge: {
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  diffLabel: {
    fontSize: 8,
    color: colors.textDim,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 1,
  },
  diffText: { color: colors.textMuted, fontSize: 14, fontWeight: "700" },

  // Prompt
  promptCard: { marginBottom: 18 },
  promptText: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 27,
    fontWeight: "500",
  },

  // Cards sections
  cardsSection: { marginBottom: 16 },
  cardsLabel: {
    fontSize: 10,
    color: colors.textDim,
    fontWeight: "700",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  cardsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

  // Villain
  villainRow: { marginBottom: 18 },

  // Divider
  choicesDivider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
    marginTop: 4,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerLabel: {
    fontSize: 11,
    color: colors.textDim,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  // Choices
  choicesSection: { gap: 10 },
  choiceBtn: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 16,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
    minHeight: 56,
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
  choiceText: { color: colors.text, fontSize: 16, fontWeight: "500", lineHeight: 22 },

  // Result
  resultSection: { marginTop: spacing.lg },
  resultHeader: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resultHeaderCorrect: {
    backgroundColor: colors.greenMuted,
    borderWidth: 1,
    borderColor: colors.greenSubtle,
  },
  resultHeaderWrong: {
    backgroundColor: colors.redMuted,
    borderWidth: 1,
    borderColor: colors.redSubtle,
  },
  resultHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  resultStatusIcon: {
    fontSize: 18,
    fontWeight: "800",
  },
  resultIconCorrect: { color: colors.green },
  resultIconWrong: { color: colors.red },
  resultTitle: { fontSize: 20, fontWeight: "800" },
  resultTitleCorrect: { color: colors.greenText },
  resultTitleWrong: { color: colors.redText },

  xpBadge: {
    backgroundColor: colors.goldMuted,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.goldSubtle,
  },
  xpText: {
    fontSize: 15,
    color: colors.goldText,
    fontWeight: "800",
    letterSpacing: 0.3,
  },

  // Explanation card
  explanationCard: { marginBottom: 12 },
  explanationLabel: {
    fontSize: 10,
    color: colors.textDim,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  explanationText: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 24,
  },

  // Rule card
  ruleCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
    borderWidth: 1,
    borderColor: colors.border,
  },
  ruleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  ruleIcon: {
    fontSize: 12,
    color: colors.green,
  },
  ruleLabel: {
    fontSize: 10,
    color: colors.green,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  ruleText: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 24,
    fontStyle: "italic",
  },

  nextBtn: { marginBottom: 10 },
  bottomSpacer: { height: 40 },
});
