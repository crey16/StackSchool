import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getFriendRequests, getFriends } from "../api/client";
import { PrimaryButton } from "../components/PrimaryButton";
import { colors, spacing, radius, typography } from "../theme";
import type { FriendProfile, FriendRequestsList } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "Friends">;

export default function FriendsScreen({ navigation }: Props) {
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [friendList, requests] = await Promise.all([
        getFriends(),
        getFriendRequests(),
      ]);
      setFriends(friendList);
      setPendingCount(requests.incoming.length);
    } catch {
      setError("Could not load friends. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const renderFriend = ({ item }: { item: FriendProfile }) => (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {item.email.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.email} numberOfLines={1}>
          {item.email}
        </Text>
        <View style={styles.statsRow}>
          <Text style={styles.stat}>Lv {item.level}</Text>
          <Text style={styles.statDot}>·</Text>
          <Text style={styles.stat}>{item.xp} XP</Text>
          <Text style={styles.statDot}>·</Text>
          <Text style={styles.stat}>{item.streak_count} streak</Text>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      {/* Top action row */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.requestsBtn}
          onPress={() => navigation.navigate("FriendRequests")}
        >
          <Text style={styles.requestsBtnText}>Requests</Text>
          {pendingCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{pendingCount}</Text>
            </View>
          )}
        </TouchableOpacity>
        <PrimaryButton
          label="Add Friends"
          onPress={() => navigation.navigate("AddFriends")}
          style={styles.addBtn}
        />
      </View>

      {error ? (
        <View style={styles.center}>
          <Text style={styles.errorBody}>{error}</Text>
          <PrimaryButton label="Try Again" onPress={fetchData} style={styles.retryBtn} />
        </View>
      ) : (
        <FlatList
          data={friends}
          keyExtractor={(item) => String(item.id)}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          renderItem={renderFriend}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No friends yet</Text>
              <Text style={styles.emptyBody}>
                Search for players by email and send a friend request.
              </Text>
              <PrimaryButton
                label="Add Friends"
                onPress={() => navigation.navigate("AddFriends")}
                style={styles.emptyBtn}
              />
            </View>
          }
        />
      )}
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
  errorBody: {
    color: colors.textMuted,
    ...typography.body,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  retryBtn: { width: 160 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  requestsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  requestsBtnText: {
    color: colors.green,
    fontSize: 14,
    fontWeight: "600",
  },
  badge: {
    backgroundColor: colors.green,
    borderRadius: radius.full,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#000",
    fontSize: 11,
    fontWeight: "800",
  },
  addBtn: { height: 40, paddingHorizontal: spacing.lg },
  list: { flex: 1 },
  listContent: { padding: spacing.md, paddingBottom: 60 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.greenSubtle,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: colors.green,
    fontSize: 18,
    fontWeight: "700",
  },
  cardInfo: { flex: 1 },
  email: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 3,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stat: {
    color: colors.textMuted,
    fontSize: 12,
  },
  statDot: {
    color: colors.textDim,
    fontSize: 12,
  },
  empty: {
    paddingTop: 60,
    alignItems: "center",
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  emptyBody: {
    color: colors.textMuted,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  emptyBtn: { width: 180 },
});
