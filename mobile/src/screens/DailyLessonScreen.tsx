import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { completeDaily, getDaily } from "../api/client";
import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { SecondaryButton } from "../components/SecondaryButton";
import { colors, spacing, radius, typography } from "../theme";
import type { DailyContent } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "DailyLesson">;

function formatTime(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 1) return "< 1 min";
  return `${mins} min`;
}

function difficultyLabel(difficulty: number | null): string {
  if (!difficulty) return "";
  const labels: Record<number, string> = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };
  return labels[difficulty] || "";
}

export default function DailyLessonScreen({ navigation }: Props) {
  const [daily, setDaily] = useState<DailyContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState("");

  const fetchDaily = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getDaily();
      setDaily(data);
    } catch {
      setError("Could not load today's lesson. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Re-fetch every time this screen comes into focus (e.g. returning from player)
  useFocusEffect(
    useCallback(() => {
      fetchDaily();
    }, [fetchDaily])
  );

  const handlePlay = async () => {
    if (!daily) return;
    setCompleting(true);
    try {
      if (!daily.is_completed) {
        await completeDaily();
      }
    } catch {
      // Non-fatal: continue to player even if completion call fails
    } finally {
      setCompleting(false);
    }

    if (daily.content_type === "lesson" && daily.lesson) {
      navigation.navigate("LessonPlayer", {
        lessonId: daily.lesson.id,
        lessonTitle: daily.lesson.title,
        contentJson: daily.lesson.content_json,
      });
    } else if (daily.content_type === "scenario" && daily.scenario) {
      navigation.navigate("ScenarioPlayer", {
        skillTag: daily.scenario.skill_tag,
        difficulty: daily.scenario.difficulty,
      });
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  if (error || !daily) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Could not load daily lesson</Text>
        <Text style={styles.errorBody}>{error}</Text>
        <PrimaryButton label="Try Again" onPress={fetchDaily} style={styles.retryBtn} />
      </View>
    );
  }

  const contentItem = daily.lesson || daily.scenario;
  const difficulty = daily.lesson?.difficulty ?? null;
  const diffLabel = difficultyLabel(difficulty);
  const timeLabel = formatTime(daily.estimated_time_seconds);
  const isCompleted = daily.is_completed;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header pill */}
        <View style={styles.dailyBadge}>
          <Text style={styles.dailyBadgeText}>DAILY LESSON</Text>
        </View>

        <Text style={styles.dateText}>{daily.date}</Text>

        <Card elevated style={styles.card}>
          {/* Type indicator */}
          <View style={styles.typePill}>
            <Text style={styles.typePillText}>
              {daily.content_type === "lesson" ? "Lesson" : "Practice Hand"}
            </Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>
            {daily.lesson?.title ?? "Practice Hand"}
          </Text>

          {/* Meta row */}
          <View style={styles.metaRow}>
            {diffLabel ? (
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{diffLabel}</Text>
              </View>
            ) : null}
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{timeLabel}</Text>
            </View>
            {daily.lesson?.lesson_type ? (
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{daily.lesson.lesson_type}</Text>
              </View>
            ) : null}
          </View>

          {/* Completed banner */}
          {isCompleted && (
            <View style={styles.completedBanner}>
              <Text style={styles.completedBannerText}>Completed today — +15 XP earned</Text>
            </View>
          )}
        </Card>

        {/* XP info */}
        {!isCompleted && (
          <View style={styles.xpRow}>
            <Text style={styles.xpText}>Complete today to earn +15 XP</Text>
          </View>
        )}

        {/* CTA */}
        <PrimaryButton
          label={isCompleted ? "Replay" : "Play"}
          onPress={handlePlay}
          loading={completing}
          style={styles.playBtn}
        />

        {isCompleted && (
          <SecondaryButton
            label="Back to Home"
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          />
        )}

        {/* Refresh note */}
        <Text style={styles.refreshNote}>
          A new lesson is available every day. Come back tomorrow.
        </Text>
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
    backgroundColor: colors.bg,
    padding: spacing.xl,
  },
  errorTitle: {
    color: colors.text,
    ...typography.h3,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  errorBody: {
    color: colors.textMuted,
    ...typography.body,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  retryBtn: { width: 160 },
  scroll: {
    padding: spacing.lg,
    paddingBottom: 60,
    alignItems: "center",
  },
  dailyBadge: {
    backgroundColor: colors.greenSubtle,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  dailyBadgeText: {
    color: colors.green,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  dateText: {
    color: colors.textDim,
    fontSize: 13,
    marginBottom: spacing.lg,
  },
  card: {
    width: "100%",
    marginBottom: spacing.lg,
  },
  typePill: {
    alignSelf: "flex-start",
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    marginBottom: spacing.sm,
  },
  typePillText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    marginBottom: spacing.md,
    lineHeight: 28,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  metaChip: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  metaChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  completedBanner: {
    marginTop: spacing.md,
    backgroundColor: colors.greenMuted,
    borderRadius: radius.sm,
    padding: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
  },
  completedBannerText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "600",
  },
  xpRow: {
    marginBottom: spacing.md,
  },
  xpText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
  playBtn: {
    width: "100%",
    marginBottom: spacing.sm,
  },
  backBtn: {
    width: "100%",
    marginBottom: spacing.md,
  },
  refreshNote: {
    color: colors.textDim,
    fontSize: 12,
    textAlign: "center",
    marginTop: spacing.md,
    lineHeight: 18,
  },
});
