import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getActivityData } from "../api/client";
import { colors, spacing, radius, typography } from "../theme";
import type { DailyActivity } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "ActivityCalendar">;

const SCREEN_WIDTH = Dimensions.get("window").width;
const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const MONTHS_TO_SHOW = 4;
const CELL_GAP = 4;
const HORIZONTAL_PADDING = spacing.lg * 2; // 24 each side
// Use gap (not marginRight), so total row width = 7*CELL_SIZE + 6*CELL_GAP
const CELL_SIZE = Math.floor((SCREEN_WIDTH - HORIZONTAL_PADDING - CELL_GAP * 6) / 7);

function xpToColor(xp: number): string {
  if (xp === 0) return colors.surfaceElevated;
  if (xp <= 20) return "#14532d";
  if (xp <= 50) return "#16a34a";
  return colors.green;
}

function formatDate(year: number, month: number, day: number): string {
  // month is 0-indexed
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface MonthData {
  year: number;
  month: number; // 0-indexed
}

function buildMonths(): MonthData[] {
  const now = new Date();
  const result: MonthData[] = [];
  for (let i = 0; i < MONTHS_TO_SHOW; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    result.push({ year: d.getFullYear(), month: d.getMonth() });
  }
  return result;
}

interface DayCell {
  day: number | null;
  dateStr: string | null;
}

function buildMonthGrid(year: number, month: number): DayCell[][] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun

  const flat: DayCell[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    flat.push({ day: null, dateStr: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    flat.push({ day, dateStr: formatDate(year, month, day) });
  }
  // Pad end to complete last row
  while (flat.length % 7 !== 0) {
    flat.push({ day: null, dateStr: null });
  }

  const rows: DayCell[][] = [];
  for (let i = 0; i < flat.length; i += 7) {
    rows.push(flat.slice(i, i + 7));
  }
  return rows;
}

interface SelectedDay {
  dateStr: string;
  activity: DailyActivity | null;
}

export default function ActivityCalendarScreen({ navigation }: Props) {
  const [activityMap, setActivityMap] = useState<Map<string, DailyActivity>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState<SelectedDay | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const months = buildMonths();

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const now = new Date();
      const startD = new Date(now.getFullYear(), now.getMonth() - MONTHS_TO_SHOW + 1, 1);
      const start = formatDate(startD.getFullYear(), startD.getMonth(), 1);
      const end = formatDate(now.getFullYear(), now.getMonth(), now.getDate());

      const data = await getActivityData(start, end);
      const map = new Map<string, DailyActivity>();
      data.forEach((d) => map.set(d.date, d));
      setActivityMap(map);
    } catch (e: any) {
      setError("Could not load activity data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  useEffect(() => {
    if (selectedDay) {
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    }
  }, [selectedDay]);

  const today = new Date();
  const todayStr = formatDate(today.getFullYear(), today.getMonth(), today.getDate());

  const renderDay = (cell: DayCell, idx: number) => {
    if (!cell.day || !cell.dateStr) {
      return <View key={`empty-${idx}`} style={styles.dayCell} />;
    }

    const activity = activityMap.get(cell.dateStr);
    const xp = activity?.xp_earned ?? 0;
    const isToday = cell.dateStr === todayStr;
    const isFuture = cell.dateStr > todayStr;
    const isSelected = selectedDay?.dateStr === cell.dateStr;

    return (
      <TouchableOpacity
        key={cell.dateStr}
        style={[
          styles.dayCell,
          styles.dayCellFilled,
          { backgroundColor: isFuture ? colors.bg : xpToColor(xp) },
          isToday && styles.todayCell,
          isSelected && styles.selectedCell,
        ]}
        onPress={() => {
          if (isFuture) return;
          const act = activityMap.get(cell.dateStr!) ?? null;
          setSelectedDay({ dateStr: cell.dateStr!, activity: act });
        }}
        activeOpacity={isFuture ? 1 : 0.7}
      >
        <Text
          style={[
            styles.dayNum,
            !isFuture && xp > 0 && styles.dayNumActive,
            isToday && styles.dayNumToday,
          ]}
        >
          {cell.day}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderMonth = ({ year, month }: MonthData) => {
    const rows = buildMonthGrid(year, month);
    return (
      <View key={`${year}-${month}`} style={styles.monthSection}>
        <Text style={styles.monthTitle}>
          {MONTH_NAMES[month]} {year}
        </Text>

        {/* Day name headers */}
        <View style={styles.gridRow}>
          {DAY_NAMES.map((d) => (
            <View key={d} style={styles.dayCell}>
              <Text style={styles.dayHeader}>{d}</Text>
            </View>
          ))}
        </View>

        {/* Weeks */}
        {rows.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.gridRow}>
            {row.map((cell, cellIdx) => renderDay(cell, cellIdx))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Activity</Text>
        <View style={styles.headerRight} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.green} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={fetchActivity} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces
        >
          {/* Legend */}
          <View style={styles.legend}>
            <Text style={styles.legendLabel}>Less</Text>
            {[0, 15, 35, 60].map((xp) => (
              <View
                key={xp}
                style={[styles.legendSquare, { backgroundColor: xpToColor(xp) }]}
              />
            ))}
            <Text style={styles.legendLabel}>More</Text>
          </View>

          {months.map(renderMonth)}

          <View style={styles.bottomSpacer} />
        </ScrollView>
      )}

      {/* Day detail modal */}
      <Modal
        visible={selectedDay !== null}
        transparent
        animationType="none"
        onRequestClose={() => setSelectedDay(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedDay(null)}
        >
          <Animated.View style={[styles.modalCard, { opacity: fadeAnim }]}>
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              {selectedDay && (
                <>
                  <Text style={styles.modalDate}>{selectedDay.dateStr}</Text>

                  {selectedDay.activity ? (
                    <>
                      <View style={styles.modalStatRow}>
                        <Text style={styles.modalStatLabel}>XP Earned</Text>
                        <Text style={styles.modalStatValue}>
                          +{selectedDay.activity.xp_earned}
                        </Text>
                      </View>
                      <View style={styles.modalStatRow}>
                        <Text style={styles.modalStatLabel}>Lessons</Text>
                        <Text style={styles.modalStatValue}>
                          {selectedDay.activity.lessons_completed}
                        </Text>
                      </View>
                      <View style={styles.modalStatRow}>
                        <Text style={styles.modalStatLabel}>Scenarios</Text>
                        <Text style={styles.modalStatValue}>
                          {selectedDay.activity.scenarios_completed}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <Text style={styles.modalEmpty}>No activity recorded.</Text>
                  )}

                  <TouchableOpacity
                    style={styles.modalClose}
                    onPress={() => setSelectedDay(null)}
                  >
                    <Text style={styles.modalCloseText}>Close</Text>
                  </TouchableOpacity>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: { width: 70 },
  backText: { color: colors.green, fontSize: 15, fontWeight: "600" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
  headerRight: { width: 70 },

  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },

  legend: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: spacing.lg,
    gap: 5,
  },
  legendLabel: { fontSize: 11, color: colors.textDim },
  legendSquare: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },

  monthSection: { marginBottom: spacing.xl },
  monthTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.sm,
  },

  // Row used for both day headers and week rows
  gridRow: {
    flexDirection: "row",
    gap: CELL_GAP,
    marginBottom: CELL_GAP,
  },

  // Base cell — shared by empty + day cells
  dayCell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    justifyContent: "center",
    alignItems: "center",
  },
  // Filled (past/present) day cell gets rounded corners + bg
  dayCellFilled: {
    borderRadius: 4,
  },
  todayCell: {
    borderWidth: 1.5,
    borderColor: colors.green,
    borderRadius: 4,
  },
  selectedCell: {
    borderWidth: 1.5,
    borderColor: colors.text,
    borderRadius: 4,
  },

  dayHeader: {
    fontSize: 10,
    color: colors.textDim,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  dayNum: {
    fontSize: 10,
    color: colors.textDim,
    fontWeight: "500",
  },
  dayNumActive: {
    color: "#fff",
    fontWeight: "700",
  },
  dayNumToday: {
    color: colors.green,
    fontWeight: "700",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  errorText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  retryBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: { color: colors.text, fontSize: 14, fontWeight: "600" },

  bottomSpacer: { height: spacing.xl },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    width: "100%",
    maxWidth: 360,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalDate: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.md,
    textAlign: "center",
  },
  modalStatRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  modalStatLabel: { ...typography.body, color: colors.textMuted },
  modalStatValue: { fontSize: 18, fontWeight: "700", color: colors.green },
  modalEmpty: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  modalClose: {
    marginTop: spacing.md,
    alignItems: "center",
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
  },
  modalCloseText: { color: colors.textMuted, fontSize: 14, fontWeight: "600" },
});
