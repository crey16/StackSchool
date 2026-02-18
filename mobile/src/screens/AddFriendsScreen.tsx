import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { searchUsers, sendFriendRequest } from "../api/client";
import { colors, spacing, radius } from "../theme";
import type { UserSearchResult } from "../types";
import type { AppStackParamList } from "../navigation";

type Props = NativeStackScreenProps<AppStackParamList, "AddFriends">;

export default function AddFriendsScreen({ navigation }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [sentIds, setSentIds] = useState<Set<number>>(new Set());
  const [sendingId, setSendingId] = useState<number | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doSearch = async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearchError("");
      return;
    }
    setSearching(true);
    setSearchError("");
    try {
      const data = await searchUsers(q.trim());
      setResults(data);
    } catch {
      setSearchError("Search failed. Check your connection.");
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleQueryChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(text), 350);
  };

  const handleSendRequest = async (userId: number) => {
    setSendingId(userId);
    try {
      await sendFriendRequest(userId);
      setSentIds((prev) => new Set(prev).add(userId));
    } catch (e: any) {
      const msg = e.message || "";
      if (msg.includes("409")) {
        // Already sent or already friends — treat as sent
        setSentIds((prev) => new Set(prev).add(userId));
      }
      // Other errors silently ignored (user sees button state unchanged)
    } finally {
      setSendingId(null);
    }
  };

  const renderResult = ({ item }: { item: UserSearchResult }) => {
    const sent = sentIds.has(item.id);
    const loading = sendingId === item.id;
    return (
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
          <Text style={styles.stats}>
            Lv {item.level} · {item.xp} XP
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, sent && styles.addBtnSent]}
          onPress={() => !sent && handleSendRequest(item.id)}
          disabled={sent || loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.green} />
          ) : (
            <Text style={[styles.addBtnText, sent && styles.addBtnTextSent]}>
              {sent ? "Sent" : "Add"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      {/* Search bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by email..."
          placeholderTextColor={colors.textDim}
          autoCapitalize="none"
          keyboardType="email-address"
          returnKeyType="search"
          value={query}
          onChangeText={handleQueryChange}
          autoFocus
        />
        {searching && (
          <ActivityIndicator
            size="small"
            color={colors.green}
            style={styles.searchSpinner}
          />
        )}
      </View>

      {searchError ? (
        <Text style={styles.errorText}>{searchError}</Text>
      ) : null}

      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        renderItem={renderResult}
        ListEmptyComponent={
          query.trim().length > 0 && !searching ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No users found for "{query}"</Text>
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    margin: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    paddingVertical: spacing.sm,
  },
  searchSpinner: { marginLeft: spacing.sm },
  errorText: {
    color: colors.red,
    fontSize: 13,
    textAlign: "center",
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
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
  addBtn: {
    backgroundColor: colors.greenSubtle,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    minWidth: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnSent: {
    backgroundColor: colors.surfaceElevated,
  },
  addBtnText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "700",
  },
  addBtnTextSent: {
    color: colors.textDim,
  },
  emptyState: {
    paddingTop: spacing.xl,
    alignItems: "center",
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
  },
});
