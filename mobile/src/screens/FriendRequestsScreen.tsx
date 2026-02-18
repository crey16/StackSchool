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
import { getFriendRequests, respondToFriendRequest } from "../api/client";
import { PrimaryButton } from "../components/PrimaryButton";
import { colors, spacing, radius, typography } from "../theme";
import type { FriendRequestOut, FriendRequestsList } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "FriendRequests">;

export default function FriendRequestsScreen({ navigation }: Props) {
  const [data, setData] = useState<FriendRequestsList>({
    incoming: [],
    outgoing: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [respondingId, setRespondingId] = useState<number | null>(null);
  const [processedIds, setProcessedIds] = useState<Set<number>>(new Set());

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getFriendRequests();
      setData(result);
      setProcessedIds(new Set());
    } catch {
      setError("Could not load requests. Check your connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, [fetchRequests])
  );

  const handleRespond = async (requestId: number, action: "accept" | "reject") => {
    setRespondingId(requestId);
    try {
      await respondToFriendRequest(requestId, action);
      setProcessedIds((prev) => new Set(prev).add(requestId));
    } catch {
      // Error silently ignored; user can retry by scrolling back
    } finally {
      setRespondingId(null);
    }
  };

  const renderIncoming = ({ item }: { item: FriendRequestOut }) => {
    const processed = processedIds.has(item.id);
    const isResponding = respondingId === item.id;
    const displayName = item.from_user?.email ?? `User #${item.from_user_id}`;

    return (
      <View style={[styles.card, processed && styles.cardProcessed]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {displayName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.email} numberOfLines={1}>
            {displayName}
          </Text>
          {item.from_user && (
            <Text style={styles.stats}>
              Lv {item.from_user.level} · {item.from_user.xp} XP
            </Text>
          )}
        </View>
        {processed ? (
          <Text style={styles.processedText}>Done</Text>
        ) : (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.acceptBtn]}
              onPress={() => handleRespond(item.id, "accept")}
              disabled={isResponding}
            >
              {isResponding ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.acceptText}>Accept</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.rejectBtn]}
              onPress={() => handleRespond(item.id, "reject")}
              disabled={isResponding}
            >
              <Text style={styles.rejectText}>Decline</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  const renderOutgoing = ({ item }: { item: FriendRequestOut }) => {
    const displayName = item.to_user?.email ?? `User #${item.to_user_id}`;
    return (
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {displayName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.email} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.stats}>Pending</Text>
        </View>
        <View style={styles.pendingPill}>
          <Text style={styles.pendingText}>Waiting</Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  const hasAny = data.incoming.length > 0 || data.outgoing.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      {error ? (
        <View style={styles.center}>
          <Text style={styles.errorBody}>{error}</Text>
          <PrimaryButton label="Try Again" onPress={fetchRequests} style={styles.retryBtn} />
        </View>
      ) : !hasAny ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>No pending requests</Text>
          <Text style={styles.emptyBody}>
            Send a friend request from the Add Friends screen.
          </Text>
          <PrimaryButton
            label="Add Friends"
            onPress={() => navigation.navigate("AddFriends")}
            style={styles.retryBtn}
          />
        </View>
      ) : (
        <FlatList
          data={[]}
          renderItem={null}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              {data.incoming.length > 0 && (
                <>
                  <Text style={styles.sectionTitle}>
                    Incoming ({data.incoming.length})
                  </Text>
                  {data.incoming.map((item) => (
                    <View key={item.id}>{renderIncoming({ item })}</View>
                  ))}
                </>
              )}
              {data.outgoing.length > 0 && (
                <>
                  <Text style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
                    Sent ({data.outgoing.length})
                  </Text>
                  {data.outgoing.map((item) => (
                    <View key={item.id}>{renderOutgoing({ item })}</View>
                  ))}
                </>
              )}
            </>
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
  retryBtn: { width: 180 },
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
  list: { flex: 1 },
  listContent: { padding: spacing.md, paddingBottom: 60 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textDim,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardProcessed: {
    opacity: 0.5,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.greenSubtle,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  avatarText: {
    color: colors.green,
    fontSize: 16,
    fontWeight: "700",
  },
  cardInfo: { flex: 1 },
  email: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 2,
  },
  stats: {
    color: colors.textMuted,
    fontSize: 12,
  },
  processedText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "600",
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  actionBtn: {
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    minWidth: 66,
    alignItems: "center",
    justifyContent: "center",
  },
  acceptBtn: {
    backgroundColor: colors.green,
  },
  rejectBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  acceptText: {
    color: "#000",
    fontSize: 13,
    fontWeight: "700",
  },
  rejectText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  pendingPill: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  pendingText: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: "600",
  },
});
