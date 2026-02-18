import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getLessons } from "../api/client";
import { useProgressStore } from "../stores/progressStore";
import { Badge, lessonTypeToBadgeVariant, lessonTypeLabel } from "../components/Badge";
import { ProgressBar } from "../components/ProgressBar";
import { PrimaryButton } from "../components/PrimaryButton";
import { colors, spacing, radius, shadows } from "../theme";
import type { Lesson } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "ModuleDetail">;

function formatTime(seconds: number | null): string | null {
  if (!seconds) return null;
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

function DifficultyDots({ difficulty }: { difficulty: number | null }) {
  if (!difficulty) return null;
  return (
    <View style={dotStyles.row}>
      {Array.from({ length: 3 }).map((_, i) => (
        <View
          key={i}
          style={[dotStyles.dot, i < difficulty ? dotStyles.dotFilled : dotStyles.dotEmpty]}
        />
      ))}
    </View>
  );
}

const dotStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: 3, alignItems: "center" },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotFilled: { backgroundColor: colors.green },
  dotEmpty: { backgroundColor: colors.border },
});

export default function ModuleDetailScreen({ route, navigation }: Props) {
  const { moduleId, moduleTitle } = route.params;
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isComplete = useProgressStore((s) => s.isComplete);

  const fetchLessons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getLessons(moduleId);
      setLessons(data);
    } catch (e: any) {
      setError("Could not load lessons. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  useEffect(() => {
    navigation.setOptions({ title: moduleTitle });
  }, [navigation, moduleTitle]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Could not load lessons</Text>
        <Text style={styles.errorBody}>{error}</Text>
        <PrimaryButton label="Try Again" onPress={fetchLessons} style={styles.retryBtn} />
      </View>
    );
  }

  const completedCount = lessons.filter((l) => isComplete(l.id)).length;
  const progress = lessons.length > 0 ? completedCount / lessons.length : 0;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      {/* Progress summary */}
      {lessons.length > 0 && (
        <View style={styles.summaryBar}>
          <View style={styles.summaryTop}>
            <Text style={styles.summaryText}>
              {completedCount} / {lessons.length} complete
            </Text>
            <Text style={styles.summaryPct}>
              {Math.round(progress * 100)}%
            </Text>
          </View>
          <ProgressBar progress={progress} height={5} />
        </View>
      )}

      <FlatList
        data={lessons}
        keyExtractor={(item) => String(item.id)}
        style={styles.flatList}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => {
          const done = isComplete(item.id);
          const timeStr = formatTime(item.estimated_time_seconds);

          return (
            <LessonCard
              item={item}
              index={index}
              done={done}
              timeStr={timeStr}
              onPress={() =>
                navigation.navigate("LessonPlayer", {
                  lessonId: item.id,
                  lessonTitle: item.title,
                  contentJson: item.content_json,
                })
              }
            />
          );
        }}
      />
    </SafeAreaView>
  );
}

function LessonCard({
  item,
  index,
  done,
  timeStr,
  onPress,
}: {
  item: Lesson;
  index: number;
  done: boolean;
  timeStr: string | null;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const entryOpacity = useRef(new Animated.Value(0)).current;
  const entrySlide = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(entryOpacity, {
        toValue: 1,
        duration: 280,
        delay: index * 50,
        useNativeDriver: true,
      }),
      Animated.timing(entrySlide, {
        toValue: 0,
        duration: 280,
        delay: index * 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const pressIn = () => {
    Animated.spring(scale, { toValue: 0.975, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  };
  const pressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40, bounciness: 3 }).start();
  };

  return (
    <Animated.View
      style={{
        opacity: entryOpacity,
        transform: [{ scale }, { translateY: entrySlide }],
        marginBottom: 10,
      }}
    >
      <TouchableOpacity
        style={[styles.card, done && styles.cardDone]}
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
      >
        {/* Left: index badge */}
        <View style={[styles.indexBadge, done && styles.indexBadgeDone]}>
          {done ? (
            <Text style={styles.indexDoneCheck}>✓</Text>
          ) : (
            <Text style={styles.indexText}>{index + 1}</Text>
          )}
        </View>

        {/* Center: info */}
        <View style={styles.cardCenter}>
          <Text style={[styles.cardTitle, done && styles.cardTitleDone]} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.cardMeta}>
            <Badge
              label={lessonTypeLabel(item.lesson_type)}
              variant={lessonTypeToBadgeVariant(item.lesson_type)}
            />
            {timeStr && (
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>{timeStr}</Text>
              </View>
            )}
            <DifficultyDots difficulty={item.difficulty} />
          </View>
        </View>

        {/* Right: status */}
        {done ? (
          <View style={styles.doneChip}>
            <Text style={styles.doneChipText}>Done</Text>
          </View>
        ) : (
          <Text style={styles.chevron}>›</Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flatList: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.bg,
    padding: spacing.xl,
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
  retryBtn: { width: 160 },
  summaryBar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  summaryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  summaryPct: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "700",
  },
  list: { padding: 16, paddingBottom: 90 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 72,
    ...shadows.sm,
  },
  cardDone: {
    borderColor: colors.greenSubtle,
    backgroundColor: colors.greenMuted,
  },
  indexBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  indexBadgeDone: {
    backgroundColor: colors.greenSubtle,
    borderColor: colors.green,
  },
  indexText: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
  indexDoneCheck: { color: colors.green, fontSize: 15, fontWeight: "700" },
  cardCenter: { flex: 1 },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 6,
    lineHeight: 20,
  },
  cardTitleDone: { color: colors.greenText },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  metaChip: {
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  metaChipText: { fontSize: 11, color: colors.textDim, fontWeight: "600" },
  doneChip: {
    backgroundColor: colors.greenSubtle,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.green,
  },
  doneChipText: { color: colors.green, fontSize: 11, fontWeight: "700" },
  chevron: { fontSize: 20, color: colors.textDim, marginLeft: 2 },
});
